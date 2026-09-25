import assert from "node:assert/strict"
import { test } from "node:test"
import { readUsage } from "../src/index"
import type { SubscriptionProvider } from "../src/provider"

const signal = () => new AbortController().signal
const ready = { status: "ready", windows: [{ seconds: 604800, remaining: 19, resetsAt: 1800000000000 }] } as const

function fixture() {
  let integrationID = "openai"
  let active = "a"
  let resolutions = 0
  let reads = 0
  const requested: string[] = []
  const api = {
    provider: { get: async () => ({ data: { id: "company-openai", integrationID } }) },
    integration: { connection: {
      active: async (id: string) => { requested.push(id); return { type: "credential", id: active } },
      resolve: async () => { resolutions++; return { type: "oauth", access: "secret" } },
    } },
  } as unknown as Parameters<typeof readUsage>[0]
  const adapter: SubscriptionProvider = { integrationID: "openai", read: async () => { reads++; return { ...ready, windows: [...ready.windows] } } }
  const read = (id = "a", abort = signal()) => readUsage(api, { providerID: "company-openai", credentialID: id }, abort, [adapter])
  return { adapter, read, requested, resolutions: () => resolutions, reads: () => reads,
    integration: (id: string) => { integrationID = id }, switchAccount: () => { active = "b" } }
}

test("provider aliases route through integrationID and validate the active profile", async () => {
  const f = fixture()
  assert.equal((await f.read("wrong")).status, "disconnected")
  assert.equal(f.resolutions(), 0)
  assert.equal((await f.read()).status, "ready")
  assert.ok(f.requested.every((id) => id === "openai"))
  assert.equal(f.reads(), 1)
})

test("unsupported providers never resolve credentials or call OpenAI", async () => {
  const f = fixture()
  f.integration("anthropic")
  assert.equal((await f.read()).status, "unsupported")
  assert.equal(f.resolutions(), 0)
  assert.equal(f.reads(), 0)
})

test("profile switches during a provider request discard its result", async () => {
  const f = fixture()
  f.adapter.read = async () => { f.switchAccount(); return { ...ready, windows: [...ready.windows] } }
  assert.equal((await f.read()).status, "disconnected")
})

test("cancelled requests do not fetch and errors do not expose credential data", async () => {
  const f = fixture()
  const controller = new AbortController()
  controller.abort()
  assert.equal((await f.read("a", controller.signal)).status, "disconnected")
  assert.equal(f.reads(), 0)
  f.adapter.read = async () => { throw new Error("secret") }
  const result = await f.read()
  assert.equal(result.status, "unavailable")
  assert.ok(!JSON.stringify(result).includes("secret"))
})
