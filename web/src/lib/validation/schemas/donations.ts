import { z } from "zod";

export const createDonationSchema = z.object({
  tx_hash: z
    .string()
    .regex(/^[a-f0-9]{64}$/i, "A valid Stellar transaction hash is required"),
  message: z.string().max(500, "Message must be 500 characters or fewer").nullable().optional(),
});

export type CreateDonationInput = z.infer<typeof createDonationSchema>;
