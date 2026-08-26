import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

import { Appointment } from '../../../core/models/appointment.model';
import { AppointmentService } from '../../../core/services/appointment.service';
import { ProfessionalProfileService } from '../../../core/services/professionalProfile.service';

import { ProfessionalProfile } from '../../../core/models/professionalProfile.model';
import { AppointmentStatus } from '../../../core/models/appointmentStatus.model';

@Component({
  selector: 'app-appointment-list-admin',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    TranslocoModule,
  ],
  templateUrl: './appointment-list-admin.html',
  styleUrl: './appointment-list-admin.scss',
})
export class AppointmentListAdmin implements OnInit {
  private readonly appointmentService = inject(AppointmentService);
  private readonly professionalProfileService = inject(ProfessionalProfileService);
  private readonly transloco = inject(TranslocoService);

  // Listado de citas
  appointments = signal<Appointment[]>([]);

  // Lista de profesionales para el filtro
  professionals = signal<ProfessionalProfile[]>([]);

  // Opciones de estado para el filtro
  statusOptions: AppointmentStatus[] = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED'];

  // Estados de control UI
  loading = signal(false);
  error = signal<string | null>(null);

  // Filtros
  state = signal<AppointmentStatus | null>(null);
  professional = signal<number | null>(null);
  // Rango de fechas (YYYY-MM-DD, inclusivos por día)
  dateFrom = signal<string | null>(null);
  dateTo   = signal<string | null>(null);

  // Estado de Paginación y Datos
  totalAppointments = signal<number>(0);
  totalPages = signal<number>(1);
  currentPage = signal<number>(1);
  limit = signal<number>(10); // Tamaño de página por defecto

  ngOnInit(): void {
    this.loadAppointments();
    this.loadProfessionals();
  }

  loadAppointments(): void {
    this.loading.set(true);
    this.error.set(null);

    this.appointmentService.listar(this.currentPage(), this.limit()).subscribe({
      next: (res) => {
        this.appointments.set(res.data);
        this.totalAppointments.set(res.meta.totalItems);
        this.totalPages.set(res.meta.totalPages);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.message || this.transloco.translate('appointment.listAdmin.errors.connection'));
        this.loading.set(false);
      }
    });
  }

  private loadProfessionals(): void {
    this.professionalProfileService.listar().subscribe({
      next: (res) => this.professionals.set(res.data ?? res),
      error: (err) => console.error('Error al cargar profesionales:', err)
    });
  }

  onFilterChange(): void {
    this.currentPage.set(1); // Reiniciar a página 1 cuando se cambia un filtro
  }

  cambiarPagina(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.currentPage.set(page);
    this.loadAppointments();
  }

  // Lista numérica de páginas [1, 2, 3...]
  pagesArray = computed(() => {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  });

  // Filtro computado de citas
  FilterAppointments = computed(() => {
    const stateSeleccionado = this.state();
    const professionalSeleccionado = this.professional();
    const dateFrom = this.dateFrom();
    const dateTo = this.dateTo();

    return this.appointments().filter((appointment) => {
      const coincideState = !stateSeleccionado || appointment.status === stateSeleccionado;

      const coincideProfessional =
        !professionalSeleccionado || appointment.idProfessional === professionalSeleccionado;

      // Día calendario de la cita (YYYY-MM-DD) tomado del ISO; si el valor
      // viniera como Date serializada en otro formato, no filtra por fecha.
      const raw = appointment.appointmentDate?.toString() ?? '';
      const appointmentDay = /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';

      const coincideDesde = !dateFrom || (appointmentDay !== '' && appointmentDay >= dateFrom);
      const coincideHasta = !dateTo || (appointmentDay !== '' && appointmentDay <= dateTo);

      return coincideState && coincideProfessional && coincideDesde && coincideHasta;
    });
  });

  // El API envía las horas como string (Prisma Decimal) o number
  formatTime(time: number | string): string {
    const value = Number(time) || 0;
    const hours = Math.floor(value);
    const minutes = Math.round((value - hours) * 60);

    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}`;
  }

  clearFilters(): void {
    this.state.set(null);
    this.professional.set(null);
    this.dateFrom.set(null);
    this.dateTo.set(null);
    this.currentPage.set(1);
  }
}