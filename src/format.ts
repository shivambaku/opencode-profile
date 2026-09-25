export function clean(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").trim()
}

export function planName(plan: string): string {
  const names: Record<string, string> = { free: "Free", plus: "Plus", pro: "Pro", prolite: "Pro Lite", team: "Team", business: "Business", enterprise: "Enterprise", edu: "Education" }
  return names[plan.toLowerCase()] ?? clean(plan)
}

export function windowLabel(seconds: number): string {
  if (seconds === 604800) return "Weekly"
  if (seconds === 86400) return "Daily"
  if (seconds % 86400 === 0) return `${seconds / 86400}-day`
  if (seconds % 3600 === 0) return `${seconds / 3600}-hour`
  return `${Math.round(seconds / 60)}-minute`
}

export function resetIn(resetsAt: number, now: number): string {
  const minutes = Math.ceil((resetsAt - now) / 60_000)
  if (minutes <= 0) return "Reset due"
  if (minutes >= 1440) return `${Math.floor(minutes / 1440)}d ${Math.floor(minutes % 1440 / 60)}h`
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
  return `${minutes}m`
}

export function resetDate(time: number): string {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(time)
}

export function updatedAgo(time: number, now: number): string {
  const minutes = Math.max(0, Math.floor((now - time) / 60_000))
  return minutes === 0 ? "Updated just now" : minutes < 60 ? `Updated ${minutes}m ago` : `Updated ${Math.floor(minutes / 60)}h ago`
}
