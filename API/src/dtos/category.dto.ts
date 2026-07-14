import { z } from "zod";

export const createCategorySchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Name must be at least 3 characters long.")
        .max(50, "Name must not exceed 50 characters."),
    description: z
        .string()
        .trim()
        .min(3, "Description must be at least 3 characters long.")
        .max(255, "Description must not exceed 255 characters."),
    state: z
        .boolean()
        .optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>;