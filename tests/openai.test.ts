import assert from "node:assert/strict"
import { test } from "node:test"
import type { Credential } from "@opencode/schema/credential"
import { Integration } from "@opencode/schema/integration"
import { accountID, fetchUsage, parseUsage, openai } from "../src/providers/openai"
import { resetIn, windowLabel } from "../src/format"

const weekly = { used_percent: 36, limit_window_seconds: 604800, reset_at: 1800000000 }
const payload = { plan_type: "pro", rate_limit: { primary_window: null, secondary_window: weekly } }

function oauth(method: string, metadata?: Record<string, unknown>): Credential.OAuth {
  return { type: "oauth", methodID: Integration.MethodID.make(method), access: "test-secret", refresh: "test-refresh", expires: 0, metadata }
}

test("weekly-only plans and differently ordered windows retain API durations", () => {
  const usage = parseUsage(payload, 1000)
  assert.deepEqual(usage.windows, [{ seconds: 604800, remaining: 64, resetsAt: 1800000000000 }])
  assert.equal(usage.updatedAt, 1000)
  assert.equal(windowLabel(usage.windows[0].seconds), "Weekly")
  const both = parseUsage({ rate_limit: {
    primary_window: weekly,
    secondary_window: { ...weekly, used_percent: 100, limit_window_seconds: 18000 },
  } })
  assert.deepEqual(both.windows.map((window) => [windowLabel(window.seconds), window.remaining]), [["Weekly", 64], ["5-hour", 0]])
  assert.equal(resetIn(1000, 2000), "Reset due")
})

test("malformed data never becomes a healthy quota reading", () => {
  for (const value of [null, {}, { rate_limit: {} }]) assert.throws(() => parseUsage(value))
  for (const change of [{ used_percent: "36" }, { used_percent: -1 }, { used_percent: 101 },
    { used_percent: NaN }, { reset_at: null }, { limit_window_seconds: 0 }]) {
    assert.throws(() => parseUsage({ rate_limit: { primary_window: { ...weekly, ...change } } }))
  }
})

test("account routing uses metadata or the account claim, tolerating malformed tokens", () => {
  const access = `header.${Buffer.from(JSON.stringify({
    "https://api.openai.com/auth": { chatgpt_account_id: "claim-account" },
  })).toString("base64url")}.signature`
  assert.equal(accountID(access), "claim-account")
  assert.equal(accountID(access, { accountID: "selected-account" }), "selected-account")
  assert.equal(accountID(access, { accountId: "selected-account" }), "selected-account")
  assert.equal(accountID("not-a-token"), undefined)
})

test("ChatGPT token sharing links to usage settings without sending credentials to Codex", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("Must not fetch") })
  for (const credential of [
    oauth("chatgpt-token-sharing"),
    oauth("chatgpt-browser", { clientID: "registered-client" }),
  ]) {
    const result = await openai.read(credential, new AbortController().signal)
    assert.equal(result.status, "unsupported")
    assert.equal(result.usageURL, "https://chatgpt.com/settings/usage")
    assert.deepEqual(result.windows, [])
    assert.doesNotMatch(result.message ?? "", /\/connect|reconnect/i)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test("legacy Codex logins route credentials only to ChatGPT and sanitize failures", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, "https://chatgpt.com/backend-api/wham/usage")
    assert.equal(options.redirect, "error")
    const headers = new Headers(options.headers)
    assert.equal(headers.get("Authorization"), "Bearer test-secret")
    assert.equal(headers.get("ChatGPT-Account-Id"), "account-a")
    return Response.json(payload)
  })
  const signal = new AbortController().signal
  for (const method of ["chatgpt-browser", "chatgpt-headless"]) {
    const result = await openai.read(oauth(method, { accountID: "account-a" }), signal)
    assert.equal(result.status, "ready")
    assert.equal(result.windows[0].remaining, 64)
  }
  for (const status of [401, 403, 429, 500]) {
    t.mock.method(globalThis, "fetch", async () => new Response("test-secret", { status }))
    const result = await fetchUsage("test-secret", undefined, signal)
    assert.equal(result.status, "unavailable")
    assert.doesNotMatch(result.message ?? "", /\/connect|reconnect/i)
    assert.ok(!JSON.stringify(result).includes("test-secret"))
  }
  t.mock.method(globalThis, "fetch", async () => { throw new Error("test-secret") })
  assert.ok(!JSON.stringify(await fetchUsage("test-secret", undefined, signal)).includes("test-secret"))
})

test("API-key profiles do not make subscription requests", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("Must not fetch") })
  const result = await openai.read({ type: "key", key: "test-key" }, new AbortController().signal)
  assert.equal(result.status, "unsupported")
  assert.equal(fetch.mock.callCount(), 0)
})
