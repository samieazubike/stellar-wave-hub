import { z } from "zod";

export const projectViewSchema = z.object({
  referrerHost: z
    .string()
    .max(253, "Invalid referrer host")
    .refine(
      (host) =>
        host === "direct" ||
        (/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(host) &&
          !host.includes("..")),
      "Invalid referrer host",
    ),
});

export const projectPrioritySchema = z.object({
  duration_days: z.number().positive().optional(),
  tx_hash: z.string().trim().min(1).optional(),
});

export const activateProjectProSchema = z.object({
  tx_hash: z
    .string()
    .regex(/^[a-f0-9]{64}$/i, "A valid Stellar transaction hash is required"),
});
