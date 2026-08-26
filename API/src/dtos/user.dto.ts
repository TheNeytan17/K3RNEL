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
    // VarChar(20) en Prisma; el formulario exige min 8. Sin phone el create falla.
    phone: z
        .string()
        .trim()
        .min(8, { error: "El teléfono debe tener al menos 8 caracteres" })
        .max(20, { error: "El teléfono no puede superar 20 caracteres" }),
    // NOTA de seguridad: NO aceptar 'role' aquí — cualquiera podría registrarse
    // como ADMIN. El rol solo se asigna por vías administrativas.
});

export const loginUserSchema = z.object({
    email: z
        .email({ error: "Debe ingresar un correo válido" }),
    password: z
        .string()
        .min(6, { error: "La contraseña debe tener al menos 6 caracteres" }),
});

// Auto-edición de perfil: la identidad viene del token, no del body.
export const updateProfileSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, { error: "El nombre debe tener al menos 2 caracteres" })
        .max(80, { error: "El nombre no puede superar 80 caracteres" }),
    // VarChar(20) en Prisma.
    phone: z
        .string()
        .trim()
        .min(6, { error: "El teléfono debe tener al menos 6 caracteres" })
        .max(30, { error: "El teléfono no puede superar 30 caracteres" }),
});

// Cambio de contraseña autenticado: exige validar la actual y confirmar la nueva.
export const changePasswordSchema = z
    .object({
        currentPassword: z
            .string()
            .min(1, { error: "Debe ingresar la contraseña actual" }),
        newPassword: z
            .string()
            .min(8, { error: "La contraseña debe tener al menos 8 caracteres" })
            .max(72, { error: "La contraseña no puede superar 72 caracteres" }),
        confirmPassword: z
            .string()
            .min(1, { error: "Debe confirmar la nueva contraseña" }),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Las contraseñas no coinciden",
    });

// Edición administrativa de usuarios: todos los campos son opcionales, pero
// debe enviarse al menos uno para evitar updates vacíos. El rol acepta solo
// los valores del enum Role de Prisma (USER / ADMIN / PROFESSIONAL).
export const updateUserSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(2, { error: "El nombre debe tener al menos 2 caracteres" })
            .max(80, { error: "El nombre no puede superar 80 caracteres" }),
        phone: z
            .string()
            .trim()
            .min(6, { error: "El teléfono debe tener al menos 6 caracteres" })
            .max(30, { error: "El teléfono no puede superar 30 caracteres" }),
        role: z.enum(Role, { error: "El rol seleccionado no es válido" }),
        state: z.boolean({ error: "El estado debe ser un valor booleano" }),
    })
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "Debe proporcionar al menos un campo para actualizar",
    });

export type RegisterUserDto = z.infer<typeof registerUserSchema>;
export type LoginUserDto = z.infer<typeof loginUserSchema>;
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
export type UpdateUserDto = z.infer<typeof updateUserSchema>;