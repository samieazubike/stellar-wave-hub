import { z } from "zod";

export const createTipSchema = z.object({
  /** Exactly one of project_id or rating_id identifies the tip recipient. */
  project_id: z.coerce.number().int().positive().optional(),
  rating_id: z.coerce.number().int().positive().optional(),

  /**
   * The Stellar transaction hash produced by payWithFreighter().
   * Must be a 64-character hex string.
   */
  tx_hash: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{64}$/, "tx_hash must be a valid 64-character hex transaction hash"),
}).refine(
  ({ project_id, rating_id }) =>
    (project_id === undefined) !== (rating_id === undefined),
  {
    message: "Provide exactly one of project_id or rating_id.",
    path: ["project_id"],
  },
);

export type CreateTipInput = z.infer<typeof createTipSchema>;
