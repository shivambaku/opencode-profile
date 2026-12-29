export interface UsageWindow {
  seconds: number
  remaining: number
  resetsAt: number
}

export interface Usage {
  status: "ready" | "unsupported" | "disconnected" | "unavailable"
  windows: UsageWindow[]
  plan?: string
  updatedAt?: number
  message?: string
  usageURL?: string
}

export interface UsageRequest {
  providerID: string
  credentialID: string
}

export function unavailable(message: string): Usage {
  return { status: "unavailable", windows: [], message }
}

export function unsupported(message: string): Usage {
  return { status: "unsupported", windows: [], message }
}
