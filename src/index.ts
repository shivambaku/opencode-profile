import type { Plugin } from "@opencode/plugin"
import { providers, type SubscriptionProvider } from "./provider"
import { ProfileUsage } from "./rpc"
import { unavailable, unsupported, type Usage, type UsageRequest } from "./types"

type Context = Parameters<Plugin.Plugin["setup"]>[0]
const changed = (): Usage => ({ status: "disconnected", windows: [], message: "The selected profile changed. Refresh to load its usage." })

export async function readUsage(api: Context, input: UsageRequest, signal: AbortSignal, adapters = providers): Promise<Usage> {
  try {
    const { data: provider } = await api.provider.get({ providerID: input.providerID })
    const integrationID = provider.integrationID ?? provider.id
    const adapter: SubscriptionProvider | undefined = adapters.find((item) => item.integrationID === integrationID)
    if (!adapter) return unsupported("Subscription usage is not supported for this provider yet.")
    const connection = await api.integration.connection.active(integrationID)
    if (connection?.type !== "credential" || connection.id !== input.credentialID) return changed()
    const credential = await api.integration.connection.resolve(connection)
    if (!credential) return unavailable("Could not read this profile. Reconnect it using /connect.")
    if (signal.aborted) return changed()
    const result = await adapter.read(credential, signal)
    const current = await api.integration.connection.active(integrationID)
    return !signal.aborted && current?.type === "credential" && current.id === input.credentialID ? result : changed()
  } catch {
    return unavailable("Could not load subscription usage. Refresh or check this profile in /connect.")
  }
}

export default {
  id: "opencode-profile",
  async setup(api) {
    await api.rpc.register(ProfileUsage, {
      read: (input, context) => readUsage(api, input as UsageRequest, context.signal),
    })
  },
} satisfies Plugin.Plugin
