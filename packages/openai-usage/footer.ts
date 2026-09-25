import type { EventEmitter } from "node:events"

// The status-footer event protocol is deliberately package-independent. Keep
// this publisher in sync with the documented protocol, not its package layout.
const UPDATE = "dotfiles.status-footer.update"
const COLLECT = "dotfiles.status-footer.collect"

interface FooterValue {
  sessionID: string
  items: readonly string[]
}

export function contributeFooter(renderer: EventEmitter, id: string, order = 50) {
  const item = { id, order, owner: Symbol(id), value: undefined as FooterValue | undefined }
  let disposed = false
  const publish = () => renderer.emit(UPDATE, { ...item })
  renderer.on(COLLECT, publish)
  return {
    update(value?: FooterValue) {
      if (disposed) return
      item.value = value
      publish()
    },
    dispose() {
      if (disposed) return
      disposed = true
      renderer.off(COLLECT, publish)
      item.value = undefined
      publish()
    },
  }
}
