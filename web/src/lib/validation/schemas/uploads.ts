import { z } from "zod";
import { MAX_FILES } from "@/lib/uploadValidation";

export const uploadFilesSchema = z.object({
  files: z
    .array(z.custom<File>((value) => typeof File !== "undefined" && value instanceof File))
    .min(1, "No files provided")
    .max(MAX_FILES, `Maximum ${MAX_FILES} files allowed`),
});
