import { z } from "zod";
import { VALID_CATEGORIES } from "@/lib/auth";

export const assignCategoriesSchema = z.object({
  categories: z.array(z.enum(VALID_CATEGORIES)).max(VALID_CATEGORIES.length),
});
