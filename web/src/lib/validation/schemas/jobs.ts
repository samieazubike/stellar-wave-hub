import { z } from "zod";

export const activateJobSchema = z.object({
  tx_hash: z
    .string()
    .regex(/^[a-f0-9]{64}$/i, "A valid Stellar transaction hash is required"),
  featured: z.boolean().optional().default(false),
});

export type ActivateJobInput = z.infer<typeof activateJobSchema>;
