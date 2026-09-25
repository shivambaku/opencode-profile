// Keep UI state in the TSX loader so Solid uses OpenCode's shared runtime.
import type { Context } from "@opencode/plugin/tui/context"
import { createEffect, createMemo, createSignal, on, onCleanup } from "solid-js"
import { clean } from "./format"
import { ProfileUsage } from "./rpc"
import { unsupported, type Usage } from "./types"

// This state belongs to the dialog: closing it aborts work and stops its clock.
export function createProfileState(api: Context) {
  const rpc = api.client.rpc(ProfileUsage)
  const [snapshot, setSnapshot] = createSignal<{ scope: string; value: Usage }>()
  const [error, setError] = createSignal<string>()
  const [loading, setLoading] = createSignal(false)
  const [now, setNow] = createSignal(Date.now())
  const session = createMemo(() => {
    const route = api.ui.router.current()
    return route.type === "session" ? api.data.session.get(route.sessionID) : undefined
  })
  const location = createMemo(() => session()?.location ?? api.location ?? api.data.location.default())
  const model = createMemo(() => session()?.model)
  const provider = createMemo(() => api.data.location.provider.list(location())?.find((item) => item.id === model()?.providerID))
  const integrationID = createMemo(() => provider()?.integrationID ?? provider()?.id ?? model()?.providerID)
  const connection = createMemo(() => api.data.location.integration.list(location())?.find((item) => item.id === integrationID())?.connections[0])
  const modelInfo = createMemo(() => api.data.location.model.list(location())?.find((item) => item.providerID === model()?.providerID && item.id === model()?.id))
  const scope = createMemo(() => {
    const active = connection()
    return JSON.stringify([location().directory, model()?.providerID, integrationID(), active?.type, active?.type === "credential" ? active.id : active?.name])
  })
  const usage = createMemo(() => snapshot()?.scope === scope() ? snapshot()?.value : undefined)
  const profile = createMemo(() => {
    const active = connection()
    return active?.type === "credential" ? clean(active.label) || "Unnamed profile"
      : active?.type === "env" ? `Environment · ${clean(active.name)}` : "Not connected"
  })
  const modelLabel = createMemo(() => {
    const selected = model()
    if (!selected) return "No model selected"
    const name = clean(modelInfo()?.name ?? selected.id)
    return selected.variant ? `${name} · ${clean(selected.variant)}` : name
  })
  const providerLabel = createMemo(() => clean(provider()?.name ?? model()?.providerID ?? "—"))
  let request: AbortController | undefined
  let disposed = false

  async function refresh() {
    if (disposed || request) return
    const controller = new AbortController()
    const key = scope()
    const current = location()
    request = controller
    setLoading(true)
    setError(undefined)
    const isCurrent = () => !disposed && !controller.signal.aborted && key === scope()
    const save = (value: Usage) => setSnapshot({ scope: key, value })
    try {
      if (!model()) {
        save({ status: "disconnected", windows: [], message: "Open a session to view its selected profile." })
        return
      }
      await Promise.all([
        api.data.location.provider.sync(current),
        api.data.location.integration.sync(current),
        api.data.location.model.sync(current),
      ])
      if (!isCurrent()) return
      const active = connection()
      if (!active) {
        save({ status: "disconnected", windows: [], message: "Connect a profile using /connect to view subscription usage." })
        return
      }
      if (active.type === "env") {
        save(unsupported("Subscription usage is not available for environment credentials."))
        return
      }
      const result = await rpc.read({ providerID: model()!.providerID, credentialID: active.id }, {
        location: current, signal: controller.signal,
      }) as Usage
      if (!isCurrent()) return
      if (result.status === "unavailable") setError(result.message)
      // Preserve the last successful reading during a same-profile outage.
      if (result.status !== "unavailable" || usage()?.status !== "ready") save(result)
      setNow(Date.now())
    } catch {
      if (isCurrent()) setError("Unable to load profile data. Press r to retry.")
    } finally {
      if (request === controller) {
        request = undefined
        setLoading(false)
      }
    }
  }

  createEffect(on(scope, () => {
    request?.abort()
    request = undefined
    setSnapshot(undefined)
    setError(undefined)
    void refresh()
  }))
  const timer = setInterval(() => setNow(Date.now()), 30_000)
  onCleanup(() => {
    disposed = true
    request?.abort()
    clearInterval(timer)
  })
  return { profile, providerLabel, modelLabel, usage, error, loading, now, refresh }
}
