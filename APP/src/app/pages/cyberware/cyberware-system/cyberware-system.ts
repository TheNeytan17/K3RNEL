import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import { ImplantService } from '../../../core/services/implant.service';
import { ImageService } from '../../../core/services/image.service';
import { BodyPart } from '../../../core/models/bodyPart.model';
import { Implant } from '../../../core/models/Implant.model';
import { BodySkeleton } from '../../../shared/components/body-skeleton/body-skeleton';

@Component({
  selector: 'app-cyberware-system',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BodySkeleton, DecimalPipe, MatIconModule, RouterLink, TranslocoModule],
  templateUrl: './cyberware-system.html',
  styleUrl: './cyberware-system.scss',
})
export class CyberwareSystem {
  private readonly implantSvc = inject(ImplantService);
  private readonly transloco = inject(TranslocoService);
  readonly imageSvc = inject(ImageService);

  // ── Estado ─────────────────────────────────────────────────
  readonly implantes = signal<Implant[]>([]);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly parteSeleccionadaId = signal<number | null>(null);
  /** Mapa bodyPartId → implantId: una selección por parte del cuerpo. */
  readonly seleccionPorParte = signal<Map<number, number>>(new Map());

  // ── Derivados ──────────────────────────────────────────────

  /** Partes del cuerpo únicas, en orden de primera aparición. */
  readonly partes = computed<BodyPart[]>(() => {
    const vistas = new Map<number, BodyPart>();
    for (const i of this.implantes()) {
      if (!vistas.has(i.bodyPart.id)) vistas.set(i.bodyPart.id, i.bodyPart);
    }
    return [...vistas.values()];
  });

  readonly itemsVisibles = computed(() => {
    const id = this.parteSeleccionadaId();
    return id === null ? this.implantes() : this.implantes().filter(i => i.bodyPartId === id);
  });

  /** Con muchas tarjetas (5+) la grilla pasa a 2 columnas para no alargar la página. */
  readonly grillaDosColumnas = computed(() => this.itemsVisibles().length > 4);

  readonly conteoPorParte = computed(() => {
    const conteo = new Map<number, number>();
    for (const i of this.implantes()) {
      conteo.set(i.bodyPartId, (conteo.get(i.bodyPartId) ?? 0) + 1);
    }
    return conteo;
  });

  readonly parteActiva = computed(() => {
    const id = this.parteSeleccionadaId();
    return id === null ? null : this.partes().find(p => p.id === id) ?? null;
  });

  /** Implante seleccionado para la parte del cuerpo actual. */
  readonly itemSeleccionado = computed(() => {
    const parteId = this.parteSeleccionadaId();
    if (parteId === null) return null;
    const implanteId = this.seleccionPorParte().get(parteId);
    if (implanteId === undefined) return null;
    return this.implantes().find(i => i.id === implanteId) ?? null;
  });

  /** Cantidad de partes con implante asignado. */
  readonly seleccionCount = computed(() => this.seleccionPorParte().size);

  /** Query params para el handoff hacia la cita: ?implants=1,5,9 */
  readonly implantsQuery = computed(() => ({
    implants: [...this.seleccionPorParte().values()].join(','),
  }));

  constructor() {
    this.cargar();
  }

  // ── Carga de datos ─────────────────────────────────────────
  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.implantSvc.listarActivos()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ data }) => {
          this.implantes.set(data);
          if (this.parteSeleccionadaId() === null) {
            const esqueleto = data.find(i => i.bodyPart.name === 'Skeleton');
            this.parteSeleccionadaId.set(esqueleto?.bodyPart.id ?? data[0]?.bodyPart.id ?? null);
          }
        },
        error: err => this.error.set(err.error?.message ?? this.transloco.translate('cyberware.system.error.loadFailed')),
      });
  }

  seleccionarParte(id: number): void {
    this.parteSeleccionadaId.set(id);
  }

  /** Selecciona un implante para la parte actual (toggle: si ya estaba seleccionado, lo quita). */
  seleccionarItem(id: number): void {
    const parteId = this.parteSeleccionadaId();
    if (parteId === null) return;
    this.seleccionPorParte.update(map => {
      const next = new Map(map);
      if (next.get(parteId) === id) next.delete(parteId);
      else next.set(parteId, id);
      return next;
    });
  }

  /** Quita la selección de la parte del cuerpo actual. */
  quitarSeleccion(): void {
    const parteId = this.parteSeleccionadaId();
    if (parteId === null) return;
    this.seleccionPorParte.update(map => {
      const next = new Map(map);
      next.delete(parteId);
      return next;
    });
  }

  /** Limpia todas las selecciones. */
  limpiarTodo(): void {
    this.seleccionPorParte.set(new Map());
  }
}
