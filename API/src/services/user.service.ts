import bcrypt from "bcryptjs";
import { Role } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";
import { RegisterUserDto, LoginUserDto, UpdateProfileDto, UpdateUserDto } from "../dtos/user.dto";
import jwt, { Secret, SignOptions } from "jsonwebtoken";
import { AppError } from "../utils/app-error";

export const userService = {
    async listar() {
        return await prisma.user.findMany({
            orderBy: { name: "asc" }
        });
    },

    async obtenerPorId(id: number) {
        return await prisma.user.findUnique({
            where: { id }
        });
    },

    async changeState(id: number) {
        const user = await this.obtenerPorId(id);
        if (!user) {
            return null;
        }
        return prisma.user.update({
            where: { id },
            data: {
                state: !user.state,
            },
        });
    },

    async registrar(data: RegisterUserDto) {
        const usuarioExists = await prisma.user.findUnique({
            where: { email: data.email }
        });
        if (usuarioExists) {
            throw AppError.conflict("El correo ya está registrado");
        }
        const hashedPassword = await bcrypt.hash(data.password, 10);
        try {
            const usuario = await prisma.user.create({
                data: {
                    email: data.email,
                    password: hashedPassword,
                    name: data.fullName,
                    // El registro público siempre crea usuarios USER (ver DTO)
                    role: Role.USER,
                    phone: data.phone,
                },
            });
            const { password, ...usuarioWithoutPassword } = usuario;
            return usuarioWithoutPassword;
        } catch (error) {
            // Carrera entre findUnique y create: el unique constraint respalda.
            if ((error as { code?: string }).code === "P2002") {
                throw AppError.conflict("El correo ya está registrado");
            }
            throw error;
        }
    },

    async login(data: LoginUserDto) {
        const usuario = await prisma.user.findUnique({
            where: { email: data.email }
        });
        if (!usuario) {
            throw new Error("Correo o contraseña incorrectos");
        }
        const isPasswordValid = await bcrypt.compare(data.password, usuario.password);
        if (!isPasswordValid) {
            throw new Error("Correo o contraseña incorrectos");
        }
        const payload = {
            id: usuario.id,
            email: usuario.email,
            role: usuario.role,
        };
        const secret: Secret = process.env.JWT_SECRET || "cyber_k3rn3l_2077";
        const options: SignOptions = {
            expiresIn: "2h",
        };
        const token = jwt.sign(payload, secret, options);
        return {
            token
        };
    },

    async perfil(usuarioId: number) {
        const usuario = await prisma.user.findUnique({
            where: { id: usuarioId },
        });
        if (!usuario) {
            throw new Error("El usuario no existe");
        }
        const { password, ...usuarioSinPassword } = usuario;

        return usuarioSinPassword;
    },

    // Auto-edición de perfil: el id SIEMPRE viene del token (ver ruta),
    // nunca del body ni de params.
    async actualizarPerfil(id: number, data: UpdateProfileDto) {
        const usuario = await prisma.user.update({
            where: { id },
            data: {
                name: data.name,
                phone: data.phone,
            },
        });
        const { password, ...usuarioSinPassword } = usuario;

        return usuarioSinPassword;
    },

    // Edición administrativa: actualiza SOLO los campos provistos y devuelve
    // el usuario sin el password (mismo contrato que perfil()).
    async actualizar(id: number, data: UpdateUserDto) {
        const usuario = await prisma.user.findUnique({
            where: { id },
        });
        if (!usuario) {
            throw AppError.notFound("El usuario no existe");
        }

        // Se construye el payload de forma condicional para no pisar campos
        // que el administrador no envió.
        const datosAActualizar: UpdateUserDto = {};
        if (data.name !== undefined) {
            datosAActualizar.name = data.name;
        }
        if (data.phone !== undefined) {
            datosAActualizar.phone = data.phone;
        }
        if (data.role !== undefined) {
            datosAActualizar.role = data.role;
        }
        if (data.state !== undefined) {
            datosAActualizar.state = data.state;
        }

        const usuarioActualizado = await prisma.user.update({
            where: { id },
            data: datosAActualizar,
        });
        const { password, ...usuarioSinPassword } = usuarioActualizado;

        return usuarioSinPassword;
    },

    async cambiarPassword(id: number, currentPassword: string, newPassword: string) {
        const usuario = await prisma.user.findUnique({
            where: { id }
        });
        if (!usuario) {
            throw new Error("Correo o contraseña incorrectos");
        }
        const isPasswordValid = await bcrypt.compare(currentPassword, usuario.password);
        if (!isPasswordValid) {
            throw new Error("Correo o contraseña incorrectos");
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({
            where: { id },
            data: { password: hashedPassword },
        });
    },
};

