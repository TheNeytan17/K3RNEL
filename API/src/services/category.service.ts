import { prisma } from "../config/prisma";
import { CreateCategoryDto } from "../dtos/category.dto";

export const categoryService = {
    async listar() {
        return await prisma.category.findMany({
            orderBy: { name: "asc" }
        });
    },
    async listarActivos() {
        return await prisma.category.findMany({
            where: { state: true },
            orderBy: { name: "asc" }
        });
    },
    async obtenerPorId(id: number) {
        return await prisma.category.findUnique({
            where: { id }
        });
    },
    async crear(data: CreateCategoryDto) {
        return prisma.category.create({
            data: {
                name: data.name,
                description: data.description
            }
        });
    },
    async actualizar(id: number, data: CreateCategoryDto) {
        await this.obtenerPorId(id); // Verificar si la categoría existe antes de actualizar
        return prisma.category.update({
            where: { id },
            data: {
                name: data.name,
                description: data.description
            }
        });
    },
    async changeState(id: number) {
        const category = await this.obtenerPorId(id);
        if (category) {
            return prisma.category.update({
                where: { id },
                data: {
                    state: !category.state,
                },
            });
        }
    }
};
