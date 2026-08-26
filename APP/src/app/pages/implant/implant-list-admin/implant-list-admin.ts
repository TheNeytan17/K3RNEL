import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

// Services
import { ImplantService } from '../../../core/services/implant.service';
import { ImageService } from '../../../core/services/image.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Implant } from '../../../core/models/Implant.model';

/** Action awaiting confirmation inside the modal */
interface PendingToggle {
  implant: Implant;
  action: 'deactivate' | 'reactivate';
}

@Component({
  selector: 'app-implant-list-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    TranslocoModule,
  ],
  templateUrl: './implant-list-admin.html',
  styleUrl: './implant-list-admin.scss',
})
export class ImplantListAdmin {
  private readonly implantService = inject(ImplantService);
  private readonly transloco = inject(TranslocoService);
  private readonly notificaciones = inject(NotificationService);

  /** Public helper for templates: builds the upload URL for each implant image. */
  readonly imageSvc = inject(ImageService);

  /** Items per page — mirrors appointment-list-admin (10). */
  private static readonly PAGE_SIZE = 10;

  // ── State ─────────────────────────────────────────────────
  readonly implants = signal<Implant[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  // Filters (client-side)
  readonly search = signal('');
  readonly stateFilter = signal<boolean | null>(null);
  readonly bodyPartFilter = signal<number | null>(null);

  // Pagination (client-side: GET /implant returns the full list)
  readonly pageSize = ImplantListAdmin.PAGE_SIZE;
  readonly currentPage = signal(1);

  // Confirm modal
  readonly pendingToggle = signal<PendingToggle | null>(null);
  readonly procesando = signal(false);
  readonly errorAccion = signal<string | null>(null);

  private readonly i18n = 'implant.listAdmin';

  // ── Derived ───────────────────────────────────────────────
  /** Distinct body parts present in the loaded catalog (no dedicated endpoint). */
  readonly bodyPartOptions = computed(() => {
    const seen = new Map<number, string>();
    for (const implant of this.implants()) {
      if (implant.bodyPart && !seen.has(implant.bodyPart.id)) {
        seen.set(implant.bodyPart.id, implant.bodyPart.name);
      }
    }
    return [...seen.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  // Pure pipeline order: body part -> search text -> state.
  readonly filteredImplants = computed(() => {
    const texto = this.search().trim().toLowerCase();
    const estado = this.stateFilter();
    const bodyPartId = this.bodyPartFilter();

    return this.implants().filter((implant) => {
      const matchesBodyPart =
        bodyPartId === null || implant.bodyPart?.id === bodyPartId;
      const name = implant.name?.toLowerCase() ?? '';
      const matchesText = texto.length === 0 || name.includes(texto);
      const matchesState = estado === null || implant.state === estado;

      return matchesBodyPart && matchesText && matchesState;
    });
  });

  readonly totalFiltered = computed(() => this.filteredImplants().length);

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalFiltered() / ImplantListAdmin.PAGE_SIZE)),
  );

  // Clamp: keeps the view valid when the filtered list shrinks below the
  // current page (e.g. a toggle deactivates the last item of the last page).
  readonly safePage = computed(() =>
    Math.min(Math.max(this.currentPage(), 1), this.totalPages()),
  );

  readonly pagedImplants = computed(() => {
    const start = (this.safePage() - 1) * ImplantListAdmin.PAGE_SIZE;
    return this.filteredImplants().slice(start, start + ImplantListAdmin.PAGE_SIZE);
  });

  // Numeric page list [1, 2, 3...] for the pagination bar.
  readonly pagesArray = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1),
  );

  ngOnInit(): void {
    this.loadImplants();
  }

  loadImplants(): void {
    this.loading.set(true);
    this.error.set(null);

    this.implantService
      .listar()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.implants.set(response.data);
        },
        error: () => {
          this.error.set(this.transloco.translate(`${this.i18n}.errors.load`));
        },
      });
  }

  clearFilters(): void {
    this.search.set('');
    this.stateFilter.set(null);
    this.bodyPartFilter.set(null);
    this.currentPage.set(1);
  }

  /** Any filter change resets pagination to the first page. */
  onFilterChange(): void {
    this.currentPage.set(1);
  }

  cambiarPagina(page: number): void {
    const destino = Math.min(Math.max(page, 1), this.totalPages());
    if (destino === this.safePage()) return;
    this.currentPage.set(destino);
  }

  // ── Toggle flow (confirm modal, same pattern as admin agenda) ──
  solicitarToggle(implant: Implant): void {
    this.errorAccion.set(null);
    this.pendingToggle.set({
      implant,
      action: implant.state ? 'deactivate' : 'reactivate',
    });
  }

  cerrarModal(): void {
    if (this.procesando()) return;
    this.pendingToggle.set(null);
  }

  confirmarToggle(): void {
    const pend = this.pendingToggle();
    if (!pend || this.procesando()) return;

    this.procesando.set(true);
    this.errorAccion.set(null);

    this.implantService
      .toggleState(pend.implant.id)
      .pipe(finalize(() => this.procesando.set(false)))
      .subscribe({
        next: ({ data }) => {
          this.pendingToggle.set(null);
          // Update local state without a full reload.
          this.implants.update((list) =>
            list.map((item) => (item.id === data.id ? data : item)),
          );
          this.notificaciones.success(
            this.transloco.translate(`${this.i18n}.confirm.toast.${pend.action}`),
          );
        },
        error: err => {
          const msg =
            err.error?.message ??
            this.transloco.translate(`${this.i18n}.errors.toggleFailed`);
          this.errorAccion.set(msg);
          this.notificaciones.error(msg);
        },
      });
  }
}
