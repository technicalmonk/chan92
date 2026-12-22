import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  buckets: {
    sources: {
      access: "private",
    },
  },
  branch: (branch) => {
    if (branch.exists) return {};
    if (branch.name.startsWith("dev-") || branch.name.startsWith("preview-")) {
      return {
        ttl: "7d",
        postgres: {
          computeSettings: {
            autoscalingLimitMinCu: 0.25,
            autoscalingLimitMaxCu: 1,
            suspendTimeout: "5m",
          },
        },
      };
    }
    return {};
  },
});
