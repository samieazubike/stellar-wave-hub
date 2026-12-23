import { z } from "zod";

export const createProjectUpdateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120, "Title must be 120 characters or fewer"),
  body: z.string().trim().min(1, "Body is required").max(5000, "Body must be 5000 characters or fewer"),
});
