import { z } from "zod";

export const featuredProjectSchema = z.object({
  featured: z.boolean().optional(),
});

export const rejectProjectSchema = z.object({
  reason: z.string().optional(),
});

export const delistProjectSchema = z.object({
  reason: z.string().optional(),
});

const featuredPaymentSchema = z.string().regex(/^[a-f0-9]{64}$/i, "A valid Stellar transaction hash is required");

export const activateFeaturedProjectSchema = z.union([
  z.object({
    projectId: z.number().int().positive("Project ID is required"),
    txHash: featuredPaymentSchema,
  }),
  z.object({
    project_id: z.number().int().positive("Project ID is required"),
    days: z.number().int(),
    tx_hash: featuredPaymentSchema.optional(),
    promoCode: z.string().optional(),
    promo_code: z.string().optional(),
  }),
]);

export type FeaturedProjectInput = z.infer<typeof featuredProjectSchema>;
export type RejectProjectInput = z.infer<typeof rejectProjectSchema>;
export type DelistProjectInput = z.infer<typeof delistProjectSchema>;
