import type { Rpc } from "@opencode/plugin/rpc"

export const ProfileUsage = {
  id: "opencode-profile",
  events: {},
  methods: {
    read: {
      input: {
        type: "object",
        properties: { providerID: { type: "string" }, credentialID: { type: "string" } },
        required: ["providerID", "credentialID"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["ready", "unsupported", "disconnected", "unavailable"] },
          plan: { type: "string" },
          updatedAt: { type: "number" },
          message: { type: "string" },
          usageURL: { type: "string" },
          windows: {
            type: "array",
            items: {
              type: "object",
              properties: {
                seconds: { type: "number", exclusiveMinimum: 0 },
                remaining: { type: "number", minimum: 0, maximum: 100 },
                resetsAt: { type: "number" },
              },
              required: ["seconds", "remaining", "resetsAt"],
              additionalProperties: false,
            },
          },
        },
        required: ["status", "windows"],
        additionalProperties: false,
      },
    },
  },
} as const satisfies Rpc.PortableDefinition
