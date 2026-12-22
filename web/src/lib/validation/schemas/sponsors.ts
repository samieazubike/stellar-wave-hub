import { z } from "zod";

export const bookHeroSponsorSchema = z.object({
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "weekStart must be YYYY-MM-DD"),
  projectId: z.coerce.number().int().positive(),
  headline: z.string().max(160).optional(),
  txHash: z.string().regex(/^[0-9a-fA-F]{64}$/, "txHash must be a Stellar transaction hash"),
});
