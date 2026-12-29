/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import type { Context } from "@opencode/plugin/tui/context"
import { createMemo, createSignal, For, Show, type JSX } from "solid-js"
import { planName, resetDate, resetIn, updatedAgo, windowLabel } from "./format"
import { createProfileState } from "./state"

export function ProfileDialog(api: Context) {
  const state = createProfileState(api)
  const theme = () => api.theme.surface("dialog")
  const [width, setWidth] = createSignal(0)
  const color = (remaining: number) => remaining <= 10 ? theme().text.feedback.error.base
    : remaining <= 25 ? theme().text.feedback.warning.base : theme().text.feedback.success.base
  api.keymap.layer(() => ({
    mode: "global",
    priority: 100,
    commands: [{ id: "profile.refresh", title: "Refresh profile usage", bind: "r", enabled: !state.loading(), run: () => void state.refresh() }],
  }))

  const Field = (props: { label: string; value: string }) => (
    <box flexDirection="row" gap={1}>
      <text width={8} flexShrink={0} fg={theme().text.muted}>{props.label}</text>
      <text flexGrow={1} flexShrink={1} minWidth={0} fg={theme().text.base}>{props.value}</text>
    </box>
  )

  // Native evaluates JSX props once. Track the view, not the dialog setup:
  // remounting the state on every loading change starts another refresh.
  const view = createMemo(() => (
    <box
      border borderColor={theme().text.action.secondary.focused}
      backgroundColor={theme().background.base}
      paddingX={2} flexDirection="column"
    >
      <box width="100%" flexDirection="column" gap={1} onSizeChange={function () { setWidth(Math.max(0, Math.floor(this.width))) }}>
        <box flexDirection="row" justifyContent="space-between" gap={1}>
          <text fg={theme().text.base}><b>Current profile</b></text>
          <Show when={state.loading()}><text fg={theme().text.muted}>Refreshing…</text></Show>
        </box>
        <box flexDirection="column">
          <Field label="Profile" value={state.profile()} />
          <Field label="Provider" value={state.providerLabel()} />
          <Field label="Model" value={state.modelLabel()} />
          <Show when={state.usage()?.plan}>{(plan) => <Field label="Plan" value={planName(plan())} />}</Show>
        </box>
        <box flexDirection="column">
          <text fg={theme().text.base} marginBottom={1}><b>Subscription usage</b></text>
          <box flexDirection="column" gap={1}>
            <For each={state.usage()?.windows}>{(window) => {
              const filled = () => Math.round(window.remaining / 100 * width())
              return <box flexDirection="column">
                <box flexDirection="row" justifyContent="space-between" gap={1}>
                  <text fg={theme().text.base}>{windowLabel(window.seconds)}</text>
                  <text fg={color(window.remaining)}>{window.remaining}% remaining</text>
                </box>
                <box flexDirection="row">
                  <text width={filled()} flexShrink={0} wrapMode="none" fg={color(window.remaining)}>{"━".repeat(filled())}</text>
                  <text width={width() - filled()} flexShrink={0} wrapMode="none" fg={theme().border.base}>{"─".repeat(width() - filled())}</text>
                </box>
                <text fg={theme().text.muted}>
                  {window.resetsAt <= state.now() ? "Reset due" : `Resets in ${resetIn(window.resetsAt, state.now())}`} · {resetDate(window.resetsAt)}
                </text>
              </box>
            }}</For>
          </box>
          <Show when={state.error()} fallback={
            <Show when={state.usage()?.message}><text fg={theme().text.muted}>{state.usage()?.message}</text></Show>
          }>
            <text fg={theme().text.feedback.warning.base}>{state.error()}</text>
          </Show>
          <Show when={state.usage()?.usageURL}>{(url) => (
            <text fg={theme().text.base}><a href={url()}>{url()}</a></text>
          )}</Show>
          <Show when={state.loading() && !state.usage()}><text fg={theme().text.muted}>Loading subscription…</text></Show>
        </box>
        <box flexDirection={width() < 46 ? "column" : "row"} justifyContent="space-between">
          <text fg={theme().text.muted}>{state.usage()?.updatedAt ? updatedAgo(state.usage()!.updatedAt!, state.now()) : ""}</text>
          <box flexDirection="row">
            <text fg={theme().text.base}>r</text>
            <text fg={theme().text.muted}> refresh · </text>
            <text fg={theme().text.base}>esc</text>
            <text fg={theme().text.muted}> close</text>
          </box>
        </box>
      </box>
    </box>
  ))
  return view as unknown as JSX.Element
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
