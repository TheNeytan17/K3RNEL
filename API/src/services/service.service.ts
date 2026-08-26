import { prisma } from "../config/prisma";
import { CreateServiceDto, UpdateServiceDto } from "../dtos/service.dto";
import { AppError } from "../utils/app-error";

export const serviceService = {
    async listar() {
        return await prisma.service.findMany({
            orderBy: { name: "asc" },
            include: {
                category: true,
                specialties: {
                    include: {
                        specialty: true
                    }
                },
                professionalProfile: {
                    include: {
                        user: true
                    }
                }
            }
        });
    },
    async listarActivos() {
        return await prisma.service.findMany({
            where: {
                state: true
            },
            orderBy: { name: "asc" },
            include: {
                category: true,
                specialties: {
                    include: {
                        specialty: true
                    }
                },
                professionalProfile: {
                    include: {
                        user: true
                    }
                }
            }
        });
    },
    async obtenerPorId(id: number) {
        return await prisma.service.findUnique({
            where: { id },
            include: {
                category: true,
                specialties: {
                    include: {
                        specialty: true
                    }
                },
                professionalProfile: {
                    include: {
                        user: true
                    }
                }
            }
        });
    },

    /**
     * Resuelve el ProfessionalProfile a partir del id del User autenticado (JWT).
     * Es la única fuente de verdad para la propiedad de un servicio cuando
     * el actor es PROFESSIONAL.
     */
    async obtenerPerfilPorUserId(idUser: number) {
        return prisma.professionalProfile.findUnique({
            where: { idUser },
        });
    },

    async crear(data: CreateServiceDto) {
        await this.validateCategory(data.categoryId);

        const professional = await this.validateProfessional(data.idProfessional);

        if (data.specialties?.length) {
            await this.validateSpecialtys(
                data.specialties.map((s) => s.specialtyId)
            );
        }


        return prisma.service.create({
            data: {
                name: data.name,
                description: data.description,
                basePrice: data.basePrice,
                estimatedDuration: data.estimatedDuration,
                mode: data.mode,
                state: data.state ?? true,

                category: {
                    connect: { id: data.categoryId }
                },
                professionalProfile: {
                    connect: { id: professional.id }
                },
                specialties: {
                    create: data.specialties?.map((s) => ({
                        specialty: {
                            connect: {
                                id: s.specialtyId
                            }
                        }
                    }))
                }
            }
        });
    },

    async actualizar(id: number, data: UpdateServiceDto) {
        await this.obtenerPorId(id); // Verificar si el servicio existe antes de actualizar
        return prisma.service.update({
            where: { id },
            data: {
                name: data.name,
                description: data.description,
                basePrice: data.basePrice,
                estimatedDuration: data.estimatedDuration,
                mode: data.mode,
                state: data.state ?? true,

                category: {
                    connect: { id: data.categoryId }
                },
                professionalProfile: {
                    connect: { id: data.idProfessional }
                },

                specialties: data.specialties
                    ? {
                        deleteMany: {},
                        create: data.specialties.map((s) => ({
                            specialtyId: s.specialtyId,
                        })),
                    }
                    : undefined,
            }
        });
    },

    async changeState(id: number) {
        const user = await this.obtenerPorId(id);
        if (user) {
            return prisma.service.update({
                where: { id },
                data: {
                    state: !user.state,
                },
            });
        }
    },

    async validateSpecialtys(specialtyIds: number[]) {
        const count = await prisma.specialty.count({
            where: {
                id: {
                    in: specialtyIds,
                },
            },
        });

        if (count !== specialtyIds.length) {
            throw AppError.badRequest("one or more of the provided specialties do not exist");
        }
    },

    async validateCategory(categoriaId: number) {
        const categoria = await prisma.category.findUnique({
            where: { id: categoriaId },
        });

        if (!categoria) {
            throw AppError.badRequest("The indicated category does not exist");
        }
    },

    async validateProfessional(professionalId?: number) {
        if (professionalId === undefined || professionalId === null) {
            throw AppError.badRequest("The indicated professional does not exist");
        }

        const professional = await prisma.professionalProfile.findUnique({
            where: { id: professionalId },
        });

        if (!professional) {
            throw AppError.badRequest("The indicated professional does not exist");
        }

        return professional;
    },
};