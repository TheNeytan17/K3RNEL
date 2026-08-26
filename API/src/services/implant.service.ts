import { prisma } from "../config/prisma";
import { ImplantConRelaciones } from "../dtos/implant.dto";

export const implantService = {
    async listar(): Promise<ImplantConRelaciones[]> {
        return await prisma.implant.findMany({
            include: { category: true, bodyPart: true },
            orderBy: { name: "asc" },
        });
    },
    async listarActivos(): Promise<ImplantConRelaciones[]> {
        return await prisma.implant.findMany({
            where: { state: true },
            include: { category: true, bodyPart: true },
            orderBy: { name: "asc" },
        });
    },
    async obtenerPorId(id: number): Promise<ImplantConRelaciones | null> {
        return await prisma.implant.findUnique({
            where: { id },
            include: { category: true, bodyPart: true },
        });
    },
    // Igual que user/category changeState: alterna el estado actual del registro.
    async changeState(id: number): Promise<ImplantConRelaciones | null> {
        const implant = await this.obtenerPorId(id);
        if (!implant) {
            return null;
        }
        return prisma.implant.update({
            where: { id },
            data: {
                state: !implant.state,
            },
            include: { category: true, bodyPart: true },
        });
    },
};
