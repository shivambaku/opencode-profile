import assert from "node:assert/strict"
import { EventEmitter } from "node:events"
import { test } from "node:test"
import { observeFooter, type FooterValue } from "../status-footer/contributions"
import { contributeFooter } from "./footer"

for (const publisherFirst of [true, false]) {
  test(`independent usage publisher interoperates with footer (${publisherFirst ? "publisher" : "footer"} first)`, () => {
    const renderer = new EventEmitter()
    const value = { sessionID: "session", items: ["Weekly 64% left"] }
    let values: readonly FooterValue[] = []
    const item = contributeFooter(renderer, "openai-usage")
    if (publisherFirst) item.update(value)
    let stop = observeFooter(renderer, (next) => { values = next })
    if (!publisherFirst) item.update(value)
    assert.deepEqual(values, [value])
    // A footer reload collects the existing contribution again.
    stop()
    values = []
    stop = observeFooter(renderer, (next) => { values = next })
    assert.deepEqual(values, [value])
    // A reloaded usage publisher supersedes its previous instance safely.
    const replacement = contributeFooter(renderer, "openai-usage")
    replacement.update({ ...value, items: ["Weekly 63% left"] })
    item.dispose()
    assert.deepEqual(values[0].items, ["Weekly 63% left"])
    replacement.dispose()
    replacement.update(value)
    assert.deepEqual(values, [])
    stop()
    assert.deepEqual(renderer.eventNames(), [])
  })
}
