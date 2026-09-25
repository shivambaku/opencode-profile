import assert from "node:assert/strict"
import { test } from "node:test"
import { clean, planName, resetIn, updatedAgo } from "../src/format"

test("provider strings are safe for a terminal and unfamiliar plans are retained", () => {
  assert.equal(clean("DigiPen\n\x07"), "DigiPen")
  assert.equal(planName("prolite"), "Pro Lite")
  assert.equal(planName("Campus Plan"), "Campus Plan")
})

test("reset and update labels distinguish due limits from fresh readings", () => {
  assert.equal(resetIn(0, 1), "Reset due")
  assert.equal(resetIn(60_000, 0), "1m")
  assert.equal(resetIn(90 * 60_000, 0), "1h 30m")
  assert.equal(resetIn(50 * 3600_000, 0), "2d 2h")
  assert.equal(updatedAgo(1000, 2000), "Updated just now")
  assert.equal(updatedAgo(0, 120_000), "Updated 2m ago")
})
