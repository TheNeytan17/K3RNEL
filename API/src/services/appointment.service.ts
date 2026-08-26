import { AppointmentStatus, Prisma } from "../../generated/prisma/client";
import { prisma } from "../config/prisma";
import { CreateAppointmentDto } from "../dtos/appointment.dto";
import { AppError } from "../utils/app-error";

const VALID_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
    PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
    ACCEPTED: ['CANCELLED', 'COMPLETED'],
    REJECTED: [],
    CANCELLED: [],
    COMPLETED: [],
};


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

    async listarPorRol(userId: number, rol: string, page: number = 1, limit: number = 10) {
        const paginar = limit > 0;
        const skip = paginar ? (page - 1) * limit : undefined;
        const take = paginar ? limit : undefined;

        let whereClause: any = {};

        if (rol === 'PROFESSIONAL') {
            // Listar citas del profesional asignado
            const professional = await prisma.professionalProfile.findFirst({
                where: { user: { id: userId } },
            });

            if (!professional) {
                return { data: [], meta: { page, limit, total: 0, pages: 0 } };
            }

            whereClause.idProfessional = professional.id;
        } else if (rol === 'USER' || rol === 'CLIENT') {
            // Listar citas del usuario (cliente)
            whereClause.idUser = userId;
        }
        // Si rol === 'ADMIN', whereClause queda vacío y retorna todas

        const data = await prisma.appointment.findMany({
            where: whereClause,
            skip,
            take,
            include: {
                user: { select: { id: true, email: true, name: true } },
                service: { select: { id: true, name: true, estimatedDuration: true } },
                reviews: true,
                professional: {
                    select: {
                        id: true,
                        user: { select: { id: true, name: true, email: true } },
                    },
                },
                appointmentStatusHistory: {
                    orderBy: { changedAt: 'desc' },
                    take: 5,
                },
            },
            orderBy: { appointmentDate: 'desc' },
        });
        const total = await prisma.appointment.count({ where: whereClause });

        return {
            data,
            meta: { page: paginar ? page : 1, limit: paginar ? limit : total, total, pages: paginar ? Math.ceil(total / limit) : 1 },
        };
    },

    async obtenerPorIdConHistorial(id: number) {
        return await prisma.appointment.findUnique({
            where: { id },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        name: true
                    }
                },
                service: {
                    select: {
                        id: true,
                        name: true,
                        estimatedDuration: true
                    }
                },
                professional: {
                    select: {
                        id: true,
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true
                            }
                        }
                    }
                },
                appointmentStatusHistory: {
                    orderBy: {
                        changedAt: 'desc'
                    },
                    take: 5
                },
                reviews: true
            }
        });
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
                },
                // Reseña del cliente (1:1) e historial de estados con actor
                reviews: {
                    include: {
                        user: { select: { id: true, name: true } }
                    }
                },
                appointmentStatusHistory: {
                    orderBy: { changedAt: 'desc' as const },
                    include: {
                        user: { select: { id: true, name: true } }
                    }
                }
            }
        });
    },

    async checkProfessionalScheduleConflict(
        professionalId: number,
        appointmentDate: Date,
        startTime: number,
        endTime: number,
        excludeAppointmentId?: number
    ): Promise<boolean> {
        // Normalizar la fecha a medianoche para comparar solo el día
        const startOfDay = new Date(appointmentDate);
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(appointmentDate);
        endOfDay.setHours(23, 59, 59, 999);

        // Buscar citas existentes del profesional en esa fecha que no estén canceladas
        const existingAppointments = await prisma.appointment.findMany({
            where: {
                idProfessional: professionalId,
                appointmentDate: {
                    gte: startOfDay,
                    lte: endOfDay,
                },
                status: {
                    in: ['PENDING', 'ACCEPTED', 'COMPLETED'],
                },
                // Excluir la cita actual si se está actualizando
                ...(excludeAppointmentId && { id: { not: excludeAppointmentId } }),
            },
            select: {
                id: true,
                startTime: true,
                endTime: true,
            },
        });

        // Verificar superposición de horarios
        // Dos intervalos [start1, end1] y [start2, end2] se superponen si:
        // start1 < end2 && start2 < end1
        for (const existing of existingAppointments) {
            const existingStart = Number(existing.startTime);
            const existingEnd = Number(existing.endTime);

            if (startTime < existingEnd && existingStart < endTime) {
                return true; // Hay conflicto
            }
        }

        return false; // No hay conflicto
    },

    async crear(data: CreateAppointmentDto) {
        // 0. Validar que no haya conflicto de horarios con el profesional
        const hasConflict = await this.checkProfessionalScheduleConflict(
            data.idProfessional,
            data.appointmentDate,
            data.startTime,
            data.endTime
        );

        if (hasConflict) {
            throw AppError.badRequest(
                "El profesional ya tiene una cita programada en ese horario"
            );
        }

        // 1. Obtener la información del servicio
        const service = await prisma.service.findUnique({
            where: { id: data.idService },
            select: { basePrice: true, allowsImplants: true }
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
            if (!service.allowsImplants) {
                throw AppError.badRequest("El servicio seleccionado no admite instalación de implantes");
            }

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

    async transicionar(
        id: number,
        action: 'accept' | 'reject' | 'cancel' | 'complete',
        actorUserId: number,
        comment?: string
    ) {
        const appointment = await prisma.appointment.findUnique({
            where: { id },
        });

        if (!appointment) {
            throw new Error('Cita no encontrada');
        }

        // Mapear acción a nuevo estado
        const actionToStatus: Record<string, AppointmentStatus> = {
            accept: 'ACCEPTED',
            reject: 'REJECTED',
            cancel: 'CANCELLED',
            complete: 'COMPLETED',
        };

        const newStatus = actionToStatus[action];

        // Validar transición
        const validNextStates = VALID_TRANSITIONS[appointment.status];
        if (!validNextStates.includes(newStatus)) {
            throw new Error(
                `No se puede transicionar de ${appointment.status} a ${newStatus}`
            );
        }

        // Validar que COMPLETE solo ocurra después de la fecha/hora de fin.
        // appointmentDate es la fecha a medianoche y endTime son HORAS decimales
        // (ver prisma/schema.prisma): 14.5 h = 14:30. NO minutos.
        if (action === 'complete') {
            const endHours = Number(appointment.endTime ?? appointment.startTime);
            const appointmentEndTime = new Date(
                appointment.appointmentDate.getTime() + endHours * 60 * 60 * 1000
            );

            if (new Date() < appointmentEndTime) {
                throw new Error(
                    'No se puede completar una cita que aún no ha finalizado'
                );
            }
        }

        const updated = await prisma.appointment.update({
            where: { id },
            data: { status: newStatus },
            include: {
                user: { select: { id: true, email: true, name: true } },
                service: { select: { id: true, name: true } },
                professional: {
                    select: { id: true, user: { select: { name: true } } },
                },
            },
        });

        // Registrar en historial con el usuario autenticado que ejecutó la acción
        await prisma.appointmentStatusHistory.create({
            data: {
                idAppointment: id,
                idUser: actorUserId,
                oldStatus: appointment.status,
                status: newStatus,
                comment: comment || `Estado cambiado a ${newStatus}`,
                changedAt: new Date(),
            },
        });

        return updated;
    },

    async actualizar(id: number, data: any) {
        // Si se están modificando campos de fecha/hora o profesional, validar conflicto
        if (data.appointmentDate || data.startTime || data.endTime || data.idProfessional) {
            const currentAppointment = await prisma.appointment.findUnique({
                where: { id },
                select: {
                    idProfessional: true,
                    appointmentDate: true,
                    startTime: true,
                    endTime: true,
                },
            });

            if (currentAppointment) {
                const professionalId = data.idProfessional ?? currentAppointment.idProfessional;
                const appointmentDate = data.appointmentDate ?? currentAppointment.appointmentDate;
                const startTime = data.startTime ?? Number(currentAppointment.startTime);
                const endTime = data.endTime ?? Number(currentAppointment.endTime);

                const hasConflict = await this.checkProfessionalScheduleConflict(
                    professionalId,
                    appointmentDate,
                    startTime,
                    endTime,
                    id // Excluir la cita actual
                );

                if (hasConflict) {
                    throw AppError.badRequest(
                        "El profesional ya tiene una cita programada en ese horario"
                    );
                }
            }
        }

        return await prisma.appointment.update({
            where: { id },
            data,
            include: {
                user: true,
                service: true,
                professional: true,
            },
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
