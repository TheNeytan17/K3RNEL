import bcrypt from "bcryptjs";
import { Role } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";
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

    async registrar(data: {
        email: string;
        password: string;
        fullName: string;
        phone: string;
    }) {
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

    async login(data: { email: string; password: string }) {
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
};

