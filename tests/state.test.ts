import assert from "node:assert/strict"
import { setImmediate } from "node:timers/promises"
import { test, type TestContext } from "node:test"
import type { Context } from "@opencode/plugin/tui/context"
import { batch, createRoot, createSignal } from "solid-js"
import { createProfileState } from "../src/state"
import type { Usage, UsageRequest } from "../src/types"

const ready = (remaining = 19): Usage => ({ status: "ready", plan: "prolite", updatedAt: 1000, windows: [{ seconds: 604800, remaining, resetsAt: 1800000000000 }] })
function fixture(t: TestContext) {
  const calls: UsageRequest[] = []
  let syncError = false
  let read: (input: UsageRequest, signal: AbortSignal) => Promise<Usage> = async () => ready()
  const result = createRoot((dispose) => {
    const [selected, setSelected] = createSignal({ providerID: "openai", id: "gpt", variant: "high" })
    const [profile, setProfile] = createSignal({ type: "credential", id: "a", label: "DigiPen" })
    const [providers, setProviders] = createSignal<object[]>()
    const [integrations, setIntegrations] = createSignal<object[]>()
    const sync = async () => {
      if (syncError) throw new Error("Offline")
      batch(() => {
        setProviders([{ id: selected().providerID, name: selected().providerID }])
        setIntegrations([{ id: selected().providerID, connections: [profile()] }])
      })
    }
    const state = createProfileState({
      client: { rpc: () => ({ read: async (input: UsageRequest, options: { signal: AbortSignal }) => {
        calls.push(input)
        return read(input, options.signal)
      } }) },
      ui: { router: { current: () => ({ type: "session", sessionID: "session" }) } },
      data: {
        session: { get: () => ({ model: selected(), location: { directory: "/fixture" } }) },
        location: {
          provider: { list: providers, sync },
          integration: { list: integrations, sync },
          model: { list: () => [{ providerID: "openai", id: "gpt", name: "GPT" }], sync: async () => {} },
        },
      },
    } as unknown as Context)
    t.after(dispose)
    return { state, dispose, setSelected, setProfile, sync }
  })
  return { ...result, calls, setRead: (handler: typeof read) => { read = handler }, setOffline: (value: boolean) => { syncError = value } }
}

test("asynchronous metadata selects the current profile, provider, model and quota", async (t) => {
  const f = fixture(t)
  await setImmediate()
  assert.equal(f.state.profile(), "DigiPen")
  assert.equal(f.state.modelLabel(), "GPT · high")
  assert.equal(f.state.usage()?.windows[0].remaining, 19)
  assert.deepEqual(f.calls, [{ providerID: "openai", credentialID: "a" }])
})

test("refresh retains the last reading during loading and same-profile failure", async (t) => {
  const f = fixture(t)
  await setImmediate()
  let resolve!: (usage: Usage) => void
  f.setRead(() => new Promise((done) => { resolve = done }))
  const pending = f.state.refresh()
  await setImmediate()
  assert.equal(f.state.loading(), true)
  assert.equal(f.state.usage()?.windows[0].remaining, 19)
  resolve({ status: "unavailable", windows: [], message: "Try later" })
  await pending
  assert.equal(f.state.loading(), false)
  assert.equal(f.state.usage()?.windows[0].remaining, 19)
  assert.equal(f.state.error(), "Try later")
  f.setRead(async () => ready(63))
  await f.state.refresh()
  assert.equal(f.state.usage()?.windows[0].remaining, 63)
  assert.equal(f.state.error(), undefined)
})

test("an in-flight old-account response cannot appear under the new profile", async (t) => {
  const f = fixture(t)
  await setImmediate()
  let resolve!: (usage: Usage) => void
  let oldSignal!: AbortSignal
  f.setRead((input, signal) => input.credentialID === "a" ? new Promise((done) => { resolve = done; oldSignal = signal }) : Promise.resolve(ready(73)))
  const old = f.state.refresh()
  await setImmediate()
  f.setProfile({ type: "credential", id: "b", label: "Personal" })
  await f.sync()
  assert.equal(f.state.usage(), undefined)
  await setImmediate()
  assert.equal(oldSignal.aborted, true)
  resolve(ready(1))
  await old
  assert.equal(f.state.profile(), "Personal")
  assert.equal(f.state.usage()?.windows[0].remaining, 73)
})

test("provider changes use that provider and clear previous subscription data", async (t) => {
  const f = fixture(t)
  await setImmediate()
  f.setRead(async () => ({ status: "unsupported", windows: [], message: "Not supported" }))
  f.setSelected({ providerID: "anthropic", id: "claude", variant: "" })
  await setImmediate()
  assert.equal(f.calls.at(-1)?.providerID, "anthropic")
  assert.equal(f.state.usage()?.status, "unsupported")
  assert.deepEqual(f.state.usage()?.windows, [])
  assert.equal(f.state.modelLabel(), "claude")
})

test("metadata errors recover on manual refresh and close cancels pending work", async (t) => {
  const f = fixture(t)
  await setImmediate()
  f.setOffline(true)
  await f.state.refresh()
  assert.ok(f.state.error())
  f.setOffline(false)
  await f.state.refresh()
  assert.equal(f.state.error(), undefined)
  let signal!: AbortSignal
  let resolve!: (usage: Usage) => void
  f.setRead((_input, abort) => new Promise((done) => { signal = abort; resolve = done }))
  const pending = f.state.refresh()
  await setImmediate()
  f.dispose()
  assert.equal(signal.aborted, true)
  resolve(ready())
  await pending
})
