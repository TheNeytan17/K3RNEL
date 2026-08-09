import { Role } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";
import { CreateSpecialtyDto } from "../dtos/specialties.dto";

export const specialtiesService = {
    async listar() {
        return await prisma.specialty.findMany({
            orderBy: { name: "asc" }
        });
    },
    
    async listarActivos() {
        return await prisma.specialty.findMany({
            where: { state: true },
            orderBy: { name: "asc" }
        });
    },

    async obtenerPorId(id: number) {
        return await prisma.specialty.findUnique({
            where: { id }
        });
    },

    async crear(data: CreateSpecialtyDto) {
        return prisma.specialty.create({
            data: {
                name: data.name,
                description: data.description,
                state: data.state ?? true,
            }
        });
    },

    async actualizar(id: number, data: CreateSpecialtyDto) {
        await this.obtenerPorId(id); // Verificar si el especialista existe antes de actualizar
        return prisma.specialty.update({
            where: { id },
            data: {
                name: data.name,
                description: data.description,
                state: data.state ?? true,
            }
        });
    },

    async changeState(id: number) {
        const specialty = await this.obtenerPorId(id);
        if (specialty) {
            return prisma.specialty.update({
                where: { id },
                data: {
                    state: !specialty.state,
                },
            });
        }
    }
};
