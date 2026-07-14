import { z } from "zod";
import { Role } from "../../generated/prisma/enums";

export const createUserSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Name must be at least 3 characters long.")
        .max(255, "Name must not exceed 255 characters."),

    email: z
        .email("Invalid email address.")
        .max(255, "Email must not exceed 255 characters."),

    password: z
        .string()
        .trim()
        .min(8, "Password must be at least 8 characters long.")
        .max(20, "Password must not exceed 20 characters."),

    phone: z
        .string()
        .trim()
        .regex(/^\d{8}$/, "Phone number must contain exactly 8 digits."),

    state: z
        .boolean()
        .optional(),

    role: z
        .enum([Role.ADMIN, Role.USER, Role.PROFESSIONAL], {
            message: "Role must be ADMIN, USER, or PROFESSIONAL.",
        })
        .optional(),
});

export const updateUserSchema = createUserSchema.partial();

export type CreateUserDto = z.infer<typeof createUserSchema>;
export type UpdateUserDto = z.infer<typeof updateUserSchema>;