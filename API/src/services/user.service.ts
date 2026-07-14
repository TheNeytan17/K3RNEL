import { Role } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";
import { CreateUserDto } from "../dtos/user.dto";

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

    async crear(data: CreateUserDto) {
        return prisma.user.create({
            data: {
                name: data.name,
                email: data.email,
                password: data.password,
                phone: data.phone,
                state: data.state ?? true,
                role: data.role ?? Role.USER,
            }
        });
    },

    async actualizar(id: number, data: CreateUserDto) {
        await this.obtenerPorId(id); // Verificar si el usuario existe antes de actualizar
        return prisma.user.update({
            where: { id },
            data: {
                name: data.name,
                email: data.email,
                password: data.password,
                phone: data.phone,
                state: data.state ?? true,
                role: data.role ?? Role.USER,
            }
        });
    },

    async changeState(id: number) {
        const user = await this.obtenerPorId(id);
        if (user) {
            return prisma.user.update({
                where: { id },
                data: {
                    state: !user.state,
                },
            });
        }
    }
};
