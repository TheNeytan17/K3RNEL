import { z } from "zod";
import { Role } from "../../generated/prisma/enums";

export const registerUserSchema = z.object({
    email: z
        .email({ error: "Debe ingresar un correo válido" }) // Zod v4: API de nivel superior 'z.email()' sin encadenar .string()
        .max(100, { error: "El correo no puede superar 100 caracteres" }),
    password: z
        .string()
        .min(6, { error: "La contraseña debe tener al menos 6 caracteres" })
        .max(255, { error: "La contraseña no puede superar 255 caracteres" }),
    fullName: z
        .string()
        .trim()
        .min(3, { error: "El nombre completo debe tener al menos 3 caracteres" })
        .max(120, { error: "El nombre completo no puede superar 120 caracteres" }),
    role: z
        .enum(Role, { 
            error: "El rol proporcionado no es válido (Debe ser USER o ADMIN)"
        })
        .optional(),
});

export const loginUserSchema = z.object({
    email: z
        .email({ error: "Debe ingresar un correo válido" }),
    password: z
        .string()
        .min(6, { error: "La contraseña debe tener al menos 6 caracteres" }),
});

export type RegisterUserDto = z.infer<typeof registerUserSchema>;
export type LoginUserDto = z.infer<typeof loginUserSchema>;