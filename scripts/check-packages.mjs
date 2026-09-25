import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { cp, mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const temp = await mkdtemp(path.join(tmpdir(), "opencode-plugins-packages-"))
const repository = path.join(temp, "repository")
const packages = ["status-footer", "openai-usage", "notifications"]
const spec = (name) => `git+file://${repository}#main::path:packages/${name}`
const run = (command, args, cwd, env = {}) => execFileSync(command, args, {
  cwd,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, GIT_TERMINAL_PROMPT: "0", ...env },
})

async function manifests(directory) {
  const result = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) result.push(...await manifests(file))
    if (entry.isFile() && entry.name === "package.json") result.push(file)
  }
  return result
}

try {
  await mkdir(repository)
  for (const name of packages) {
    const destination = path.join(repository, "packages", name)
    await cp(path.join(root, "packages", name), destination, {
      recursive: true,
      filter: (source) => path.basename(source) !== "node_modules",
    })
  }
  run("git", ["init", "-b", "main"], repository)
  run("git", ["add", "."], repository)
  run("git", ["-c", "user.name=Package check", "-c", "user.email=packages@example.invalid",
    "-c", "commit.gpgsign=false", "commit", "-m", "Package fixture"], repository)

  for (const name of packages) {
    const consumer = path.join(temp, name)
    await mkdir(consumer)
    const output = run("opencode", ["plugin", "add", spec(name)], consumer, {
      XDG_CONFIG_HOME: path.join(consumer, "config"),
      XDG_CACHE_HOME: path.join(consumer, "cache"),
      XDG_DATA_HOME: path.join(consumer, "data"),
      XDG_STATE_HOME: path.join(consumer, "state"),
    })
    const candidates = await manifests(consumer)
    const found = []
    for (const file of candidates) {
      const manifest = JSON.parse(await readFile(file, "utf8"))
      if (manifest.name === `@shivambaku/opencode-${name}`) found.push({ file, manifest })
    }
    assert.equal(found.length, 1, `Expected one installed ${name} package: ${output}; found ${found.map(item => item.file)}`)
    const { file, manifest } = found[0]
    const installed = path.dirname(file)
    for (const entry of Object.values(manifest.exports)) {
      assert.ok((await readFile(path.join(installed, entry))).length, `Missing export: ${entry}`)
    }
    if (manifest.exports["./tui"]) {
      run(process.execPath, ["--input-type=module", "-e", `
        import { createRequire } from "node:module"
        const require = createRequire(${JSON.stringify(file)})
        for (const peer of ["@opentui/core", "@opentui/solid", "solid-js"]) require.resolve(peer)
      `], consumer)
    }
    await readFile(path.join(installed, "LICENSE"))
    console.log(`OK: ${name} installs independently from a Git subdirectory`)
  }
} catch (error) {
  if (error.stderr) console.error(String(error.stderr))
  throw error
} finally {
  await rm(temp, { recursive: true, force: true })
}
