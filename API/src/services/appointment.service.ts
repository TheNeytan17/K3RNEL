import { AppointmentStatus, Prisma } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";
import { CreateAppointmentDto, UpdateAppointmentDto } from "../dtos/appointment.dto";
import { AppError } from "../utils/app-error";

export const appointmentService = {
    async listar(page: number = 1, limit: number = 0) {
        // Si limit es 0, asumimir que se quieren todos los registros
        const paginar = limit > 0;

        const skip = paginar ? (page - 1) * limit : undefined;
        const take = paginar ? limit : undefined;

        const [totalItems, data] = await Promise.all([
            prisma.appointment.count(),
            prisma.appointment.findMany({
                skip,
                take,
                include: {
                    professional: {
                        include: {
                            user: true
                        }
                    },
                    user: true,
                    service: true,
                    appointmentImplants: {
                        include: {
                            implant: true
                        }
                    }
                }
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

    async obtenerPorId(id: number) {
        return await prisma.appointment.findUnique({
            where: { id },
            include: {
                professional: {
                    include: {
                        user: true
                    }
                },
                user: true,
                service: true,
                appointmentImplants: {
                    include: {
                        implant: true
                    }
                }
            }
        });
    },

    async crear(data: CreateAppointmentDto) {
        // 1. Obtener la información del servicio
        const service = await prisma.service.findUnique({
            where: { id: data.idService },
            select: { basePrice: true }
        });

        if (!service) {
            throw AppError.notFound("Service not found");
        }

        // Normalizar la lista de implantes (si es undefined o null pasa a ser [])
        const implantsList = data.implants ?? [];
        let totalPrice = service.basePrice;
        const implantMap = new Map<number, typeof service.basePrice>();

        // 2. Procesar implantes SOLO si vienen en la petición
        if (implantsList.length > 0) {
            const implantIds = implantsList.map(i => i.id);

            await this.validateImplants(implantIds);

            const dbImplants = await prisma.implant.findMany({
                where: {
                    id: { in: implantIds }
                },
                select: {
                    id: true,
                    basePrice: true
                }
            });

            for (const imp of dbImplants) {
                implantMap.set(imp.id, imp.basePrice);
            }

            for (const item of implantsList) {
                const price = implantMap.get(item.id);
                if (price) {
                    totalPrice = totalPrice.plus(price.mul(item.quantity));
                }
            }
        }

        // 3. Crear la cita en Prisma
        return prisma.appointment.create({
            data: {
                idUser: data.idUser,
                idProfessional: data.idProfessional,
                idService: data.idService,
                appointmentDate: data.appointmentDate,
                startTime: data.startTime,
                endTime: data.endTime,
                mode: data.mode,
                status: AppointmentStatus.PENDING,
                userComment: data.userComment,
                professionalComment: null,
                totalPrice: totalPrice,

                // Si hay implantes, se crea la relación; si no, se pasa undefined para ignorarla
                ...(implantsList.length > 0 && {
                    appointmentImplants: {
                        create: implantsList.map(item => ({
                            quantity: item.quantity,
                            unitPrice: implantMap.get(item.id)!,
                            implant: {
                                connect: { id: item.id }
                            }
                        }))
                    }
                })
            }
        });
    },

    //Revisar 
    async actualizar(id: number, data: UpdateAppointmentDto) {
        await this.obtenerPorId(id); // Verificar si el usuario existe antes de actualizar
        return prisma.appointment.update({
            where: { id },
            data: {
                idUser: data.idUser,
                idProfessional: data.idProfessional,
                appointmentDate: data.appointmentDate,
                startTime: data.startTime,
                endTime: data.endTime,
                status: data.status,
                professionalComment: data.professionalComment,
            }
        });
    },

    async validateImplants(implantIds: number[]) {
        const count = await prisma.implant.count({
            where: {
                id: {
                    in: implantIds,
                },
            },
        });

        if (count !== implantIds.length) {
            throw AppError.badRequest("one or more of the provided implants do not exist");
        }
    },
};
