import { z } from "zod";
import { Mode, Role } from "../../generated/prisma/enums";

export const createProfessionalSchema = z.object({
    title: z
        .string()
        .trim()
        .min(3, "Title must be at least 3 characters long.")
        .max(100, "Title must not exceed 100 characters."),

    description: z
        .string()
        .trim()
        .min(10, "Description must be at least 10 characters long."),

    yearsOfExperience: z
        .number()
        .nonnegative("Year of experience must be greater than or equal to 0."),

    mode: z
        .enum([Mode.HYBRID, Mode.PRESENTIAL, Mode.VIRTUAL], {
            message: "Mode must be HYBRID, PRESENTIAL, or VIRTUAL.",
        })
        .optional(),

    address: z
        .string()
        .trim()
        .min(5, "Address must be at least 5 characters long.")
        .max(255, "Address must not exceed 255 characters."),

    hourlyRate: z
        .number()
        .nonnegative("Hourly rate must be greater than or equal to 0."),

    disponibility: z
        .boolean()
        .optional(),

    image: z
        .string()
        .trim()
        .max(255)
        .optional(),

    user: z.object({
        name: z.string(),
        email: z.string().email(),
        password: z.string(),
        phone: z.string(),
        state: z.boolean().optional(),
    }),

});

export const updateProfessionalSchema = createProfessionalSchema.partial();

export type CreateProfessionalDto = z.infer<typeof createProfessionalSchema>;
export type UpdateProfessionalDto = z.infer<typeof updateProfessionalSchema>;