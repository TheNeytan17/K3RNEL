import { z } from "zod";
import { Role } from "../../generated/prisma/enums";

export const createSpecialtySchema = z.object({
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

export const updateSpecialtySchema = createSpecialtySchema.partial();

export type CreateSpecialtyDto = z.infer<typeof createSpecialtySchema>;
export type UpdateSpecialtyDto = z.infer<typeof updateSpecialtySchema>;