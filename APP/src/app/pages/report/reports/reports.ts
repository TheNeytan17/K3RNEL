import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  computed,
  effect,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

// ng2-charts v7 — standalone, no NgModules
import { BaseChartDirective } from 'ng2-charts';
import {
  Chart,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  DoughnutController,
  BarController,
} from 'chart.js';

import { ReportService } from '../../../core/services/report.service';
import {
  ReporteCitasPorEstado,
  FilaReporteProfesional,
  FilaReporteCalificaciones,
} from '../../../core/models/report.model';
import { jsPDF } from 'jspdf';

// Registrar controladores/elementos de Chart.js que usaremos
Chart.register(
  ArcElement, BarElement, CategoryScale, LinearScale,
  Tooltip, Legend, DoughnutController, BarController
);

// ── Design tokens K3RNEL ─────────────────────────────────────
const COLOR_MAP: Record<string, string> = {
  PENDING:   '#C8FF17',
  ACCEPTED:  '#22C55E',
  COMPLETED: '#00E5FF',
  CANCELLED: '#6B7280',
  REJECTED:  '#EF4444',
};

@Component({
  selector: 'app-reports',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatIconModule,
    TranslocoModule,
    BaseChartDirective,
    DecimalPipe,
  ],
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
})
export class Reports {
  private readonly reportSvc = inject(ReportService);
  private readonly transloco = inject(TranslocoService);

  /** Instancia viva del gráfico del tab activo (para exportar a PNG) */
  readonly chartRef = viewChild(BaseChartDirective);
  readonly exportando = signal(false);

  /** Idioma activo como signal: los labels de charts se re-traducen al cambiar */
  private readonly lang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

  // ── Pestañas ──────────────────────────────────────────────
  readonly tabActiva = signal<'estado' | 'profesional' | 'calificaciones'>('estado');

  // ── Filtros ────────────────────────────────────────────────
  readonly filtroProfesional = new FormControl<string>('');
  readonly filtroDesde       = new FormControl<string>('');
  readonly filtroHasta       = new FormControl<string>('');

  /** Rango rápido seleccionado (para resaltar el chip activo) */
  readonly rangoActivo = signal<'hoy' | '7' | '30' | 'todo'>('todo');

  // ── Loading / Error ───────────────────────────────────────
  readonly cargandoEstado  = signal(false);
  readonly cargandoProf    = signal(false);
  readonly cargandoCal     = signal(false);
  readonly errorEstado     = signal<string | null>(null);
  readonly errorProf       = signal<string | null>(null);
  readonly errorCal        = signal<string | null>(null);

  // ── Raw data ──────────────────────────────────────────────
  readonly dataEstado = signal<ReporteCitasPorEstado | null>(null);
  readonly dataProf   = signal<FilaReporteProfesional[]>([]);
  readonly dataCal    = signal<FilaReporteCalificaciones[]>([]);

  /** Profesionales únicos (unión de ambos reportes) para el <select> */
  readonly profesionales = computed(() => {
    const mapa = new Map<number, string>();
    for (const r of this.dataProf()) mapa.set(r.professionalId, r.professionalName);
    for (const r of this.dataCal())  mapa.set(r.professionalId, r.professionalName);
    return [...mapa]
      .map(([value, name]) => ({ value: String(value), name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  private readonly profesionalSig = toSignal(this.filtroProfesional.valueChanges, { initialValue: '' });

  // ── Filtro por estado (chips clickeables) ─────────────────
  /** Estados excluidos del reporte activo: { PENDING: true, ... } */
  readonly excluidos = signal<Record<string, boolean>>({});

  toggleEstado(key: string): void {
    this.excluidos.update(m => ({ ...m, [key]: !m[key] }));
  }

  /** Keys visibles según los chips no excluidos */
  readonly estadosVisibles = computed(() =>
    this.estadoKeys.filter(k => !this.excluidos()[k])
  );

  private readonly estaExcluido = (k: string) => !!this.excluidos()[k];

  /** Filas por profesional, acotadas al profesional elegido */
  readonly dataProfFiltrada = computed(() => {
    const p = this.profesionalSig();
    const rows = this.dataProf();
    return p ? rows.filter(r => String(r.professionalId) === p) : rows;
  });

  /** Calificaciones, acotadas al profesional elegido */
  readonly dataCalFiltrada = computed(() => {
    const p = this.profesionalSig();
    const rows = this.dataCal();
    return p ? rows.filter(r => String(r.professionalId) === p) : rows;
  });

  // ── Chart configs ─────────────────────────────────────────

  /** Reporte 1 — Doughnut por estado */
  readonly doughnutData = computed(() => {
    this.lang(); // re-traducir labels al cambiar de idioma
    const d = this.dataEstado();
    const keys = this.estadosVisibles();
    if (!d || !keys.length) return null;
    return {
      labels: keys.map(k => this.transloco.translate(`report.reports.status.${k}`)),
      datasets: [{
        data: keys.map(k => d.resumen[k as keyof typeof d.resumen] ?? 0),
        backgroundColor: keys.map(k => COLOR_MAP[k]),
        borderColor: '#08090B',
        borderWidth: 2,
      }],
    };
  });

  readonly doughnutOptions = {
    responsive: true,
    // El círculo se EXPANDA desde el centro mientras barre
    animation: { animateRotate: true, animateScale: true },
    transitions: {
      show: {
        animation: {
          duration: 1100,
          easing: 'easeOutQuart' as const,
          delay: (ctx: any) =>
            ctx.type === 'data' && ctx.mode === 'default' ? ctx.dataIndex * 130 : 0,
        },
      },
    },
    plugins: {
      legend: { display: false }, // los chips de estado hacen de leyenda
      tooltip: { backgroundColor: '#181C20', titleColor: '#C8FF17', bodyColor: '#F5F7FA' },
    },
  };

  /** Reporte 2 — Bar horizontal por profesional */
  readonly barProfData = computed(() => {
    this.lang();
    const rows = this.dataProfFiltrada();
    if (!rows.length) return null;
    const t = (k: string) => this.transloco.translate(`report.reports.charts.${k}`);
    const posibles: { key: string; label: string; color: string; get: (r: FilaReporteProfesional) => number }[] = [
      { key: 'COMPLETED', label: t('completed'), color: '#00E5FF', get: r => r.citasCompletadas },
      { key: 'PENDING',   label: t('pending'),   color: '#C8FF17', get: r => r.citasPendientes },
      { key: 'CANCELLED', label: t('cancelled'), color: '#6B7280', get: r => r.citasCanceladas },
    ];
    return {
      labels: rows.map(r => r.professionalName),
      datasets: posibles
        .filter(d => !this.estaExcluido(d.key))
        .map(d => ({
          label: d.label,
          data: rows.map(r => d.get(r)),
          backgroundColor: d.color,
        })),
    };
  });

  readonly barProfOptions = {
    indexAxis: 'y' as const,
    responsive: true,
    animations: {
      // Se LLENAN desde cero sobre el eje de valor (horizontal => x)
      x: { from: 0 },
      numbers: { duration: 1100, easing: 'easeOutQuart' as const, delay: (ctx: any) =>
        ctx.type === 'data' && ctx.mode === 'default' ? ctx.dataIndex * 150 : 0 },
    },
    plugins: {
      legend: { labels: { color: '#97A0AA', font: { family: "'Share Tech Mono'" } } },
      tooltip: { backgroundColor: '#181C20', titleColor: '#C8FF17', bodyColor: '#F5F7FA' },
    },
    scales: {
      x: { ticks: { color: '#97A0AA', font: { family: "'Share Tech Mono'" } }, grid: { color: '#2A3138' }, stacked: true },
      y: { ticks: { color: '#F5F7FA', font: { family: "'Share Tech Mono'" } }, grid: { color: '#2A3138' }, stacked: true },
    },
  };

  /** Reporte 3 — Bar de promedios de calificación */
  readonly barCalData = computed(() => {
    this.lang();
    const rows = this.dataCalFiltrada();
    if (!rows.length) return null;
    return {
      labels: rows.map(r => r.professionalName),
      datasets: [{
        label: this.transloco.translate('report.reports.charts.average'),
        data: rows.map(r => r.promedioCalificacion),
        backgroundColor: rows.map(r =>
          r.promedioCalificacion >= 4 ? '#22C55E' :
          r.promedioCalificacion >= 3 ? '#C8FF17' : '#EF4444'
        ),
        borderColor: '#08090B',
        borderWidth: 1,
      }],
    };
  });

  readonly barCalOptions = {
    responsive: true,
    animations: {
      y: { from: 0 }, // se llenan desde la base hacia arriba
      numbers: { duration: 1100, easing: 'easeOutQuart' as const, delay: (ctx: any) =>
        ctx.type === 'data' && ctx.mode === 'default' ? ctx.dataIndex * 150 : 0 },
    },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: '#181C20', titleColor: '#C8FF17', bodyColor: '#F5F7FA' },
    },
    scales: {
      x: { ticks: { color: '#F5F7FA', font: { family: "'Share Tech Mono'" } }, grid: { color: '#2A3138' } },
      y: {
        min: 0, max: 5,
        ticks: { color: '#97A0AA', font: { family: "'Share Tech Mono'" }, stepSize: 1 },
        grid: { color: '#2A3138' },
      },
    },
  };

  // ── Totales para las summary cards ───────────────────────
  readonly totalEstado = computed(() => {
    const d = this.dataEstado();
    if (!d) return 0;
    return this.estadosVisibles()
      .reduce((sum, k) => sum + (d.resumen[k as keyof typeof d.resumen] ?? 0), 0);
  });
  readonly mejorProfesional = computed(() => {
    const rows = this.dataCalFiltrada();
    if (!rows.length) return null;
    return rows.reduce((best, r) => r.promedioCalificacion > best.promedioCalificacion ? r : best, rows[0]);
  });

  constructor() {
    // Carga inicial (calificaciones no depende de filtros de fecha)
    this.cargarEstado();
    this.cargarProfesional();
    this.cargarCalificaciones();

    // Auto-aplicado: cualquier cambio recarga sin pulsar "Aplicar"
    this.filtroProfesional.valueChanges.subscribe(() => this.cargarEstado());
    this.filtroDesde.valueChanges.subscribe(() => { this.rangoActivo.set('todo'); this.aplicarFiltros(); });
    this.filtroHasta.valueChanges.subscribe(() => { this.rangoActivo.set('todo'); this.aplicarFiltros(); });
  }

  // ── Carga de datos ────────────────────────────────────────
  cargarEstado(): void {
    this.cargandoEstado.set(true);
    this.errorEstado.set(null);
    this.reportSvc.citasPorEstado({
      dateFrom:       this.filtroDesde.value ?? undefined,
      dateTo:         this.filtroHasta.value ?? undefined,
      professionalId: Number(this.filtroProfesional.value) || undefined,
    })
    .pipe(finalize(() => this.cargandoEstado.set(false)))
    .subscribe({
      next: ({ data }) => this.dataEstado.set(data),
      error: err => this.errorEstado.set(err.error?.message ?? this.transloco.translate('report.reports.error.loadFailed')),
    });
  }

  cargarProfesional(): void {
    this.cargandoProf.set(true);
    this.errorProf.set(null);
    this.reportSvc.citasPorProfesional({
      dateFrom: this.filtroDesde.value ?? undefined,
      dateTo:   this.filtroHasta.value ?? undefined,
    })
    .pipe(finalize(() => this.cargandoProf.set(false)))
    .subscribe({
      next: ({ data }) => this.dataProf.set(data),
      error: err => this.errorProf.set(err.error?.message ?? this.transloco.translate('report.reports.error.loadFailed')),
    });
  }

  cargarCalificaciones(): void {
    this.cargandoCal.set(true);
    this.errorCal.set(null);
    this.reportSvc.calificaciones()
    .pipe(finalize(() => this.cargandoCal.set(false)))
    .subscribe({
      next: ({ data }) => this.dataCal.set(data),
      error: err => this.errorCal.set(err.error?.message ?? this.transloco.translate('report.reports.error.loadFailed')),
    });
  }

  aplicarFiltros(): void {
    this.cargarEstado();
    this.cargarProfesional();
  }

  /** Chips de rango rápido: Hoy / 7d / 30d / Todo */
  aplicarRango(rango: 'hoy' | '7' | '30' | 'todo'): void {
    this.rangoActivo.set(rango);
    const hoy = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    if (rango === 'todo') {
      this.filtroDesde.setValue('');
      this.filtroHasta.setValue('');
      return; // valueChanges ya disparan la recarga
    }

    const dias = rango === 'hoy' ? 0 : Number(rango);
    const desde = new Date(hoy);
    desde.setDate(hoy.getDate() - dias);
    // emitEvent:false para que la suscripción no pise el chip activo
    this.filtroDesde.setValue(fmt(desde), { emitEvent: false });
    this.filtroHasta.setValue(fmt(hoy), { emitEvent: false });
    this.aplicarFiltros();
  }

  limpiarFiltros(): void {
    this.filtroProfesional.setValue('', { emitEvent: false });
    this.filtroDesde.setValue('', { emitEvent: false });
    this.filtroHasta.setValue('', { emitEvent: false });
    this.rangoActivo.set('todo');
    this.cargarEstado();
    this.cargarProfesional();
  }

  cambiarTab(tab: 'estado' | 'profesional' | 'calificaciones'): void {
    this.tabActiva.set(tab);
  }

  // ── Exportación a PDF ─────────────────────────────────────
  private static readonly PDF_DARK: [number, number, number] = [8, 9, 11];
  private static readonly PDF_LIME: [number, number, number] = [200, 255, 23];
  private static readonly PDF_CYAN: [number, number, number] = [0, 229, 255];
  private static readonly PDF_MUTED: [number, number, number] = [151, 160, 170];
  private static readonly PDF_WHITE: [number, number, number] = [245, 247, 250];
  private static readonly PDF_PANEL: [number, number, number] = [13, 15, 19];

  /**
   * Copia el canvas del gráfico a un lienzo offscreen pintando primero el
   * fondo oscuro (los canvas de Chart.js son transparentes). No muta el
   * gráfico en pantalla, así que nunca lo deja desconfigurado.
   */
  private capturarChart(chartInstance?: { canvas?: HTMLCanvasElement; data?: { datasets?: { data?: unknown[] }[] } }): string | null {
    const src = chartInstance?.canvas;
    const tieneDatos = !!chartInstance?.data?.datasets?.some(
      ds => Array.isArray(ds.data) && ds.data.length > 0,
    );
    if (!src || !src.width || !src.height || !tieneDatos) return null;

    const off = document.createElement('canvas');
    off.width = src.width;   // backing store natural (2x en pantallas retina)
    off.height = src.height;

    const ctx = off.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#08090B';
    ctx.fillRect(0, 0, off.width, off.height);
    ctx.drawImage(src, 0, 0);

    return off.toDataURL('image/png');
  }

  /** Página cyberpunk: fondo, grilla técnica, barra neón, brackets, cabecera */
  private pintarPagina(doc: jsPDF, titulo: string): void {
    const [dr, dg, db] = Reports.PDF_DARK;
    doc.setFillColor(dr, dg, db);
    doc.rect(0, 0, 210, 297, 'F');

    // Barra neón superior doble (lima + cyan)
    doc.setFillColor(...Reports.PDF_LIME);
    doc.rect(0, 6, 210, 1, 'F');
    doc.setFillColor(...Reports.PDF_CYAN);
    doc.rect(0, 7.4, 210, 0.4, 'F');

    // Brackets de esquina
    doc.setDrawColor(...Reports.PDF_LIME);
    doc.setLineWidth(0.5);
    const b = 6, m = 4;
    doc.line(m, m + b, m, m); doc.line(m, m, m + b, m);                    // TL
    doc.line(210 - m - b, m, 210 - m, m);                                // TR horizontal
    doc.line(210 - m, m, 210 - m, m + b);                                  // TR vertical

    // Cabecera terminal
    doc.setFont('courier', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...Reports.PDF_LIME);
    doc.text('> K3RNEL //', 14, 18);
    doc.setTextColor(...Reports.PDF_WHITE);
    doc.text(titulo.toUpperCase(), 52, 18);

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...Reports.PDF_MUTED);
    doc.text(
      `${this.transloco.translate('report.reports.export.generated')}: ${new Date().toLocaleString()}`,
      14, 24,
    );
    doc.setDrawColor(42, 49, 56);
    doc.setLineWidth(0.3);
    doc.line(14, 27, 196, 27);
  }

  /**
   * Las fuentes estándar de jsPDF usan WinAnsi: sin ₡ ni ★ ni flechas.
   * Mapear a equivalentes y eliminar cualquier carácter fuera de Latin-1
   * (nombres de usuario podrían traer emojis u otros símbolos).
   */
  private static sanitizar(txt: string): string {
    return String(txt)
      .replace(/₡/g, '$ ')
      .replace(/[★⭐]/g, '*')
      .replace(/[→←]/g, '-')
      .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '');
  }

  private static colorHex(k: string): string {
    return ({ PENDING: '#C8FF17', ACCEPTED: '#22C55E', COMPLETED: '#00E5FF', CANCELLED: '#6B7280', REJECTED: '#EF4444' } as Record<string, string>)[k] ?? '#97A0AA';
  }

  private static hexToRgb(hex: string): [number, number, number] {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  /** Pie de página terminal en todas las hojas */
  private pintarPies(doc: jsPDF): void {
    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setDrawColor(42, 49, 56);
      doc.setLineWidth(0.3);
      doc.line(14, 285, 196, 285);
      doc.setFont('courier', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...Reports.PDF_MUTED);
      doc.text('K3RNEL // SYS.REPORTS', 14, 290);
      doc.text(`PAGE ${i}/${total}`, 196 - 18, 290);
    }
  }

  /**
   * Tabla terminal con word-wrap por celda.
   * Modelo de coords: cada fila tiene un TOPE (top) y sus textos se dibujan
   * con línea base = top + baseOff + j*lh, así el fondo SIEMPRE envuelve al texto.
   */
  private dibujarTabla(
    doc: jsPDF,
    headers: string[],
    rows: string[][],
    yStart: number,
  ): number {
    const marginX = 14;
    const tableW = 196 - marginX;
    const colW = tableW / headers.length;
    const padX = 1.5;
    const lh = 3.6;      // alto de renglón
    const baseOff = 2.9; // distancia tope-de-renglón -> línea base del texto

    doc.setFontSize(8);
    const wrap = (txt: string): string[] =>
      doc.splitTextToSize(Reports.sanitizar(txt), colW - padX * 2);

    // ── Encabezado ──
    const headTop = yStart;
    doc.setFont('courier', 'bold');
    doc.setTextColor(...Reports.PDF_LIME);
    const headLines = headers.map(h => wrap(h.toUpperCase()));
    const headRows = Math.max(...headLines.map(l => l.length));
    const headBlockH = headRows * lh + 3;

    // Banda de fondo primero...
    doc.setFillColor(...Reports.PDF_PANEL);
    doc.rect(marginX, headTop - 1, tableW, headBlockH + 1, 'F');

    // ...y texto encima (baseline derivada del MISMO tope)
    headLines.forEach((lines, i) => {
      lines.forEach((line, j) =>
        doc.text(line, marginX + i * colW + padX, headTop + baseOff + j * lh),
      );
    });

    // Línea neón bajo el encabezado
    let y = headTop + headBlockH;
    doc.setDrawColor(...Reports.PDF_LIME);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, 196, y);
    y += 4;

    // ── Filas ──
    doc.setFont('courier', 'normal');
    for (const row of rows) {
      const cells = row.map(c => wrap(c));
      const linesCount = Math.max(1, ...cells.map(c => c.length));
      const blockH = linesCount * lh + 2;

      if (y + blockH > 283) {
        this.pintarPagina(doc, this.transloco.translate('report.reports.headline'));
        y = 32;
        doc.setFont('courier', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...Reports.PDF_WHITE);
      }

      // Filas transparentes: solo el texto sobre el fondo del documento
      cells.forEach((lines, i) => {
        lines.forEach((line, j) =>
          doc.text(line, marginX + i * colW + padX, y + baseOff + j * lh),
        );
      });

      y += blockH;
    }

    // Línea de cierre cyan
    doc.setDrawColor(...Reports.PDF_CYAN);
    doc.setLineWidth(0.25);
    doc.line(marginX, y + 1, 196, y + 1);
    return y + 5;
  }


  async exportarPdf(): Promise<void> {
    if (this.exportando()) return;
    this.exportando.set(true);
    try {
      // dejar que el signal llegue al botón antes del trabajo pesado
      await new Promise(res => setTimeout(res, 30));

      const t = (k: string) => this.transloco.translate(`report.reports.${k}`);
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const tab = this.tabActiva();
      this.pintarPagina(doc, t('headline'));

      let y = 34;

      // Rango activo en la cabecera
      const desde = this.filtroDesde.value || '...';
      const hasta = this.filtroHasta.value || '...';
      doc.setFontSize(9);
      doc.setTextColor(...Reports.PDF_MUTED);
      doc.text(`${t('filters.from')}: ${desde}   ${t('filters.to')}: ${hasta}`, 150 - 10, 16);

      // ── Gráfico del tab activo (captura NO invasiva) ──
      const img = this.capturarChart(this.chartRef()?.chart);
      if (img) {
        // proporción desde el bitmap natural del canvas (ya nítido en retina)
        const src = this.chartRef()!.chart!.canvas!;
        let w = 170;
        let h = (w * src.height) / src.width;
        if (h > 95) {
          h = 95;
          w = (h * src.width) / src.height;
        }
        const x = (210 - w) / 2;

        doc.addImage(img, 'PNG', x, y, w, h);
        y += h + 8;
      }

      // ── Contenido por tab ──
      if (tab === 'estado' && this.dataEstado()) {
        const d = this.dataEstado()!;

        // Stat boxes con el color de cada estado
        const visibles = this.estadosVisibles();
        const gap = 8;
        // Ancho adaptativo: NUNCA exceder el marco de contenido (14..196)
        const boxW = Math.min(34, (182 - (visibles.length - 1) * gap) / Math.max(1, visibles.length));
        const totalW = visibles.length * boxW + (visibles.length - 1) * gap;
        const startX = 14 + Math.max(0, (182 - totalW) / 2); // centrado
        visibles.forEach((k, i) => {
          const colorHex = Reports.colorHex(k);
          const bx = startX + i * (boxW + gap);

          doc.setFillColor(...Reports.PDF_PANEL);
          doc.rect(bx, y, boxW, 20, 'F');
          doc.setDrawColor(...Reports.PDF_MUTED);
          doc.setLineWidth(0.3);
          doc.rect(bx, y, boxW, 20, 'S');
          // tira superior del color del estado
          const [sr, sg, sb] = Reports.hexToRgb(colorHex);
          doc.setFillColor(sr, sg, sb);
          doc.rect(bx, y, boxW, 1.4, 'F');

          doc.setFont('courier', 'bold');
          doc.setFontSize(14);
          doc.setTextColor(...Reports.PDF_WHITE);
          doc.text(String(d.resumen[k as keyof typeof d.resumen] ?? 0), bx + boxW / 2, y + 11, { align: 'center' });
          doc.setFont('courier', 'normal');
          doc.setFontSize(7);
          doc.setTextColor(...Reports.PDF_MUTED);
          doc.text(
            this.transloco.translate(`report.reports.status.${k}`).toUpperCase(),
            bx + boxW / 2, y + 16.5,
            { align: 'center', maxWidth: boxW - 4 },
          );
        });

        y += 28;

        y = this.dibujarTabla(
          doc,
          [t('table.status'), t('table.total'), t('table.pct')],
          this.estadosVisibles().map(k => [
            this.transloco.translate(`report.reports.status.${k}`),
            String(d.resumen[k as keyof typeof d.resumen] ?? 0),
            this.totalEstado() > 0
              ? (((d.resumen[k as keyof typeof d.resumen] ?? 0) / this.totalEstado()) * 100).toFixed(1)
              : '0',
          ]),
          y,
        );
      }

      if (tab === 'profesional') {
        y = this.dibujarTabla(
          doc,
          [t('table.operator'), t('table.total'), t('table.completed'), t('table.pending'), t('table.cancelled'), t('table.estIncome')],
          this.dataProfFiltrada().map(r => [
            r.professionalName, String(r.totalCitas), String(r.citasCompletadas),
            String(r.citasPendientes), String(r.citasCanceladas), `$ ${r.ingresoEstimado}`,
          ]),
          y,
        );
      }

      if (tab === 'calificaciones') {
        // Banner destacado del mejor operador (siempre visible)
        const mejor = this.mejorProfesional();
        if (mejor) {
          doc.setFillColor(13, 17, 6);
          doc.setDrawColor(...Reports.PDF_LIME);
          doc.setLineWidth(0.4);
          doc.rect(14, y, 182, 15, 'FD');

          doc.setFont('courier', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(...Reports.PDF_LIME);
          doc.text(`${t('highlight.bestOperator')}:`, 18, y + 6.5);
          doc.setTextColor(...Reports.PDF_WHITE);
          doc.text(Reports.sanitizar(mejor.professionalName), 78, y + 6.5);
          doc.setFont('courier', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(...Reports.PDF_MUTED);
          doc.text(
            Reports.sanitizar(`* ${mejor.promedioCalificacion} /5 - ${mejor.totalResenas} ${t('highlight.reviewsSuffix')}`),
            18, y + 11.5,
          );
          y += 21;
        }

        y = this.dibujarTabla(
          doc,
          [t('table.operator'), t('table.avg'), t('table.reviewsCount')],
          this.dataCalFiltrada().map(r => [
            r.professionalName, `★ ${r.promedioCalificacion}`, String(r.totalResenas),
          ]),
          y,
        );
      }

      // pie de página numerado en todas las hojas
      this.pintarPies(doc);
      doc.save(`k3rnel-reporte-${tab}-${new Date().toISOString().slice(0, 10)}.pdf`);
    } finally {
      this.exportando.set(false);
    }
  }

  // Helper para keys tipadas en template
  readonly estadoKeys = ['PENDING', 'ACCEPTED', 'COMPLETED', 'CANCELLED', 'REJECTED'] as const;
  readonly colorMap = COLOR_MAP;
}