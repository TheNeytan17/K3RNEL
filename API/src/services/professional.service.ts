import { Role } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";
import { CreateProfessionalDto, UpdateProfessionalDto } from "../dtos/professional.dto";

export const professionalService = {
    async listar(page: number = 1, limit: number = 0) {
        // Si limit es 0, asumimir que se quieren todos los registros
        const paginar = limit > 0;

        const skip = paginar ? (page - 1) * limit : undefined;
        const take = paginar ? limit : undefined;

        const [totalItems, data] = await Promise.all([
            prisma.professionalProfile.count(),
            prisma.professionalProfile.findMany({
                skip,
                take,
                include: {
                    user: true,
                },
                orderBy: { createdAt: "asc" }
            })
        ]);

        const totalPages = paginar ? Math.ceil(totalItems / limit) : 1

        return {
            meta: {
                totalItems,
                totalPages,
                currentPage: paginar ? page : 1,
                limit: paginar ? limit : totalItems
            },
            data
        };
    },

    async listarActivos() {
        return await prisma.professionalProfile.findMany({
            where: {
                isAvailable: true
            },
            include: {
                user: true,
            }
        });
    },

    async obtenerPorId(id: number) {
        return await prisma.professionalProfile.findUnique({
            where: { id },
            include: {
                specialties: {
                    include: {
                        specialty: true
                    }
                },
                services: true,
                user: true
            }
        });
    },

    async crear(data: CreateProfessionalDto) {
        return prisma.professionalProfile.create({
            data: {
                title: data.title,
                description: data.description,
                yearsOfExperience: data.yearsOfExperience,
                mode: data.mode,
                address: data.address,
                hourlyRate: data.hourlyRate,
                disponibility: data.disponibility,
                image: data.image,

                user: {
                    create: {
                        name: data.user.name,
                        email: data.user.email,
                        password: data.user.password,
                        phone: data.user.phone,
                    },
                },
            },
        });
    },

    async actualizar(id: number, data: UpdateProfessionalDto) {
        await this.obtenerPorId(id); // Verificar si el usuario existe antes de actualizar
        return prisma.professionalProfile.update({
            where: { id },
            data: {
                title: data.title,
                description: data.description,
                yearsOfExperience: data.yearsOfExperience,
                mode: data.mode,
                address: data.address,
                hourlyRate: data.hourlyRate,
                disponibility: data.disponibility,
                image: data.image,
                
                user: {
                    update: {
                        name: data.user?.name,
                        email: data.user?.email,
                        password: data.user?.password,
                        phone: data.user?.phone,
                    },
                },
            },
        });
    },

    async changeState(id: number) {
        const user = await this.obtenerPorId(id);
        if (user) {
            return prisma.professionalProfile.update({
                where: { id },
                data: {
                    isAvailable: !user.isAvailable,
                },
            });
        }
    }
};
