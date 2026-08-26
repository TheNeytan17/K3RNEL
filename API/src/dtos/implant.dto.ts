import { BodyPart, Implant, ImplantCategory } from "../../generated/prisma/client";

// ─────────────────────────────────────────────────────────────
// Tipos de retorno
// ─────────────────────────────────────────────────────────────

export interface ImplantConRelaciones extends Implant {
    category: ImplantCategory;
    bodyPart: BodyPart;
}
