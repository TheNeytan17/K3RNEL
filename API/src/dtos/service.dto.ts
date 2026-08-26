import { z } from "zod";
import { Mode, Role } from "../../generated/prisma/enums";
import { specialtiesService } from "../services/specialties.service";

export const createServiceSchema = z.object({
    // Optional: PROFESSIONAL actors get their own profile id forced server-side,
    // so clients are never trusted with ownership.
    idProfessional: z
        .number()
        .nonnegative("Hourly rate must be greater than or equal to 0.")
        .optional(),

    name: z
        .string()
        .trim()
        .min(3, "Name must be at least 3 characters long.")
        .max(100, "Name must not exceed 100 characters."),

    description: z
        .string()
        .trim()
        .max(255, "Description must not exceed 255 characters."),

    basePrice: z
        .number()
        .nonnegative("Hourly rate must be greater than or equal to 0."),

    estimatedDuration: z
        .number()
        .nonnegative("Hourly rate must be greater than or equal to 0."),

    mode: z
        .enum([Mode.PRESENTIAL, Mode.VIRTUAL, Mode.HYBRID], {
            message: "Mode must be PRESENTIAL, VIRTUAL, or HYBRID.",
        })
        .optional(),

    state: z
        .boolean()
        .optional(),

    categoryId: z
        .number()
        .nonnegative("Hourly rate must be greater than or equal to 0."),

    specialties: z
        .array(
            z.object({
                specialtyId: z.number().int().positive(),
            })
        )
        .optional(),
});

export const updateServiceSchema = createServiceSchema.partial();

export type CreateServiceDto = z.infer<typeof createServiceSchema>;
export type UpdateServiceDto = z.infer<typeof updateServiceSchema>;