import type { Credential } from "@opencode/schema/credential"
import type { Usage } from "./types"
import { openai } from "./providers/openai"

export interface SubscriptionProvider {
  integrationID: string
  read(credential: Credential.Value, signal: AbortSignal): Promise<Usage>
}

// Add an adapter here when another integration supports subscription usage.
// Provider aliases are resolved through OpenCode's integrationID on the server.
export const providers: readonly SubscriptionProvider[] = [openai]
