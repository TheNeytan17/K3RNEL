import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ReportService } from '../../../core/services/report.service';
import { FilaReporteProfesional } from '../../../core/models/report.model';

type EstadoCita = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

type RangoRapido = 'hoy' | '7' | '30' | 'todo';

// ── Design tokens K3RNEL (mismos colores que la agenda y reportes admin) ──
const COLOR_MAP: Record<EstadoCita, string> = {
  PENDING:   '#C8FF17',
  ACCEPTED:  '#22C55E',
  COMPLETED: '#00E5FF',
  CANCELLED: '#6B7280',
  REJECTED:  '#EF4444',
};

const ESTADOS: readonly EstadoCita[] = ['COMPLETED', 'ACCEPTED', 'PENDING', 'CANCELLED', 'REJECTED'];

const RANGOS: readonly RangoRapido[] = ['hoy', '7', '30', 'todo'];

/** Clave i18n del chip de rango rápido (reutiliza las etiquetas del reporte admin) */
const RANGO_LABEL: Record<RangoRapido, string> = {
  hoy: 'today',
  '7': 'last7',
  '30': 'last30',
  todo: 'all',
};

@Component({
  selector: 'app-report-professional',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule, TranslocoModule],
  templateUrl: './report-professional.html',
  styleUrl: './report-professional.scss',
})
export class ReportProfessional {
  private readonly reportSvc = inject(ReportService);
  private readonly transloco = inject(TranslocoService);

  // ── Filtros ────────────────────────────────────────────────
  readonly filtroDesde = new FormControl<string>('', { nonNullable: true });
  readonly filtroHasta = new FormControl<string>('', { nonNullable: true });
  readonly rangoActivo = signal<RangoRapido>('todo');

  private readonly desdeSig = toSignal(this.filtroDesde.valueChanges, { initialValue: '' });
  private readonly hastaSig = toSignal(this.filtroHasta.valueChanges, { initialValue: '' });

  // ── Estado ─────────────────────────────────────────────────
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  /** Fila propia que devuelve el backend para el profesional autenticado */
  readonly fila = signal<FilaReporteProfesional | null>(null);

  // ── Constantes expuestas a la plantilla ────────────────────
  readonly colorMap = COLOR_MAP;
  readonly estados = ESTADOS;
  readonly rangos = RANGOS;

  // ── Derivados ──────────────────────────────────────────────
  readonly totalCitas = computed(() => this.fila()?.totalCitas ?? 0);

  readonly tasaCompletado = computed(() => {
    const f = this.fila();
    if (!f || f.totalCitas === 0) return 0;
    return Math.round((f.citasCompletadas / f.totalCitas) * 100);
  });

  constructor() {
    // Recarga cuando cambia cualquier filtro de fecha. La primera
    // ejecución del effect cubre la carga inicial de datos.
    effect(() => {
      this.desdeSig();
      this.hastaSig();
      this.cargar();
    });
  }

  contadorDe(estado: EstadoCita): number {
    const f = this.fila();
    if (!f) return 0;
    switch (estado) {
      case 'COMPLETED': return f.citasCompletadas;
      case 'ACCEPTED':  return f.citasAceptadas;
      case 'PENDING':   return f.citasPendientes;
      case 'CANCELLED': return f.citasCanceladas;
      case 'REJECTED':  return f.citasRechazadas;
    }
  }

  /** Ancho % de la barra relativa al estado más frecuente */
  anchoBarra(estado: EstadoCita): number {
    const max = Math.max(1, ...ESTADOS.map(e => this.contadorDe(e)));
    return Math.round((this.contadorDe(estado) / max) * 100);
  }

  porcentaje(estado: EstadoCita): number {
    const total = this.totalCitas();
    return total === 0 ? 0 : Math.round((this.contadorDe(estado) / total) * 100);
  }

  labelDe(rango: RangoRapido): string {
    return RANGO_LABEL[rango];
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.reportSvc
      .citasPorProfesional({
        dateFrom: this.filtroDesde.value || undefined,
        dateTo: this.filtroHasta.value || undefined,
      })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ data }) => this.fila.set(data[0] ?? null),
        error: err =>
          this.error.set(
            err.error?.message ??
            this.transloco.translate('report.professional.error.loadFailed'),
          ),
      });
  }

  aplicarRango(rango: RangoRapido): void {
    this.rangoActivo.set(rango);

    const hoy = new Date();
    // YYYY-MM-DD en fecha local (evita el corrimiento de toISOString/UTC)
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    switch (rango) {
      case 'hoy':
        this.filtroDesde.setValue(iso(hoy));
        this.filtroHasta.setValue(iso(hoy));
        break;
      case '7':
      case '30': {
        const desde = new Date(hoy);
        desde.setDate(desde.getDate() - (rango === '7' ? 6 : 29));
        this.filtroDesde.setValue(iso(desde));
        this.filtroHasta.setValue(iso(hoy));
        break;
      }
      case 'todo':
        this.filtroDesde.setValue('');
        this.filtroHasta.setValue('');
        break;
    }
  }

  limpiarFiltros(): void {
    this.rangoActivo.set('todo');
    this.filtroDesde.setValue('');
    this.filtroHasta.setValue('');
  }
}
