/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import type { Context } from "@opencode/plugin/tui/context"
import { createSignal, For, Show } from "solid-js"
import { planName, resetDate, resetIn, updatedAgo, windowLabel } from "./format"
import { createProfileState } from "./state"

export function ProfileDialog(api: Context) {
  const state = createProfileState(api)
  const [width, setWidth] = createSignal(48)
  const color = (remaining: number) => remaining <= 10 ? api.theme.text.feedback.error.base
    : remaining <= 25 ? api.theme.text.feedback.warning.base : api.theme.text.feedback.success.base
  const barWidth = () => Math.max(8, Math.min(48, width()))
  api.keymap.layer(() => ({
    mode: "global",
    priority: 100,
    commands: [{ id: "profile.refresh", title: "Refresh profile usage", bind: "r", enabled: !state.loading(), run: state.refresh }],
  }))

  const Field = (props: { label: string; value: string }) => (
    <box flexDirection="row" gap={1}>
      <text width={9} flexShrink={0} fg={api.theme.text.muted}>{props.label}</text>
      <text flexShrink={1} fg={api.theme.text.base}>{props.value}</text>
    </box>
  )

  return (
    <box flexDirection="column" padding={1} gap={1} onSizeChange={function () { setWidth(Math.max(8, this.width - 2)) }}>
      <box flexDirection="row" justifyContent="space-between" gap={1}>
        <text fg={api.theme.text.base}><b>Current profile</b></text>
        <Show when={state.loading()}><text fg={api.theme.text.muted}>Refreshing…</text></Show>
      </box>
      <box flexDirection="column">
        <Field label="Profile" value={state.profile()} />
        <Field label="Provider" value={state.providerLabel()} />
        <Field label="Model" value={state.modelLabel()} />
        <Show when={state.usage()?.plan}>{(plan) => <Field label="Plan" value={planName(plan())} />}</Show>
      </box>
      <box flexDirection="column" gap={1} border={["top"]} borderColor={api.theme.border.base} paddingTop={1}>
        <text fg={api.theme.text.muted}>SUBSCRIPTION</text>
        <For each={state.usage()?.windows}>{(window) => {
          const filled = () => Math.round(window.remaining / 100 * barWidth())
          return <box flexDirection="column">
            <box flexDirection="row" justifyContent="space-between" gap={1}>
              <text fg={api.theme.text.base}><b>{windowLabel(window.seconds)}</b></text>
              <text fg={color(window.remaining)}>{window.remaining}% remaining</text>
            </box>
            <box flexDirection="row">
              <text wrapMode="none" fg={color(window.remaining)}>{"━".repeat(filled())}</text>
              <text wrapMode="none" fg={api.theme.border.base}>{"━".repeat(barWidth() - filled())}</text>
            </box>
            <text fg={api.theme.text.muted}>
              {window.resetsAt <= state.now() ? "Reset due" : `Resets in ${resetIn(window.resetsAt, state.now())}`} · {resetDate(window.resetsAt)}
            </text>
          </box>
        }}</For>
        <Show when={state.error()} fallback={
          <Show when={state.usage()?.message}><text fg={api.theme.text.muted}>{state.usage()?.message}</text></Show>
        }>
          <text fg={api.theme.text.feedback.warning.base}>{state.error()}</text>
        </Show>
        <Show when={state.loading() && !state.usage()}><text fg={api.theme.text.muted}>Loading subscription…</text></Show>
      </box>
      <box flexDirection="row" justifyContent="space-between" flexWrap="wrap" gap={1} paddingTop={1}>
        <text fg={api.theme.text.muted}>{state.usage()?.updatedAt ? updatedAgo(state.usage()!.updatedAt!, state.now()) : ""}</text>
        <text fg={api.theme.text.muted}>r refresh · esc close</text>
      </box>
    </box>
  )
}

export default Plugin.define({
  id: "opencode-profile-tui",
  setup(api) {
    return api.ui.slot({
      append: "app",
      render: () => {
        api.keymap.layer(() => ({
          mode: "global",
          commands: [{
            id: "profile.show", title: "Current profile and subscription", group: "Profile", palette: true,
            slash: { name: "profile" },
            run() {
              api.ui.dialog.set({ size: "medium", centered: true })
              api.ui.dialog.show(() => ProfileDialog(api))
            },
          }],
        }))
        return null
      },
    })
  },
})
