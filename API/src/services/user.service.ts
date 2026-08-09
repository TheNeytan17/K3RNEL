import bcrypt from "bcryptjs";
import { Role } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";
import jwt, { Secret, SignOptions } from "jsonwebtoken";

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
        name: string;
        role?: Role;
    }) {
        const usuarioExists = await prisma.user.findUnique({
            where: { email: data.email }
        });
        if (usuarioExists) {
            throw new Error("El correo ya está registrado");
        }
        const hashedPassword = await bcrypt.hash(data.password, 10);
        const usuario = await prisma.user.create({
            data: {
                email: data.email,
                password: hashedPassword,
                name: data.name,
                role: data.role ?? Role.USER,
                phone: "",
            },
        });
        const { password, ...usuarioWithoutPassword } = usuario;
        return usuarioWithoutPassword;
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

