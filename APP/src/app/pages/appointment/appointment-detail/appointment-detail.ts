import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Appointment } from '../../../core/models/appointment.model';
import { Review } from '../../../core/models/review.model';
import { AppointmentService } from '../../../core/services/appointment.service';

@Component({
  selector: 'app-appointment-detail',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './appointment-detail.html',
  styleUrl: './appointment-detail.scss',
})
export class AppointmentDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly appointmentService = inject(AppointmentService);

  appointment = signal<Appointment | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.error.set('The appointment ID is not valid.');
      return;
    }
    this.loadAppointment(id);
  }

  loadAppointment(id: number): void {
    this.loading.set(true);
    this.error.set(null);

    this.appointmentService.obtenerPorId(id).subscribe({
      next: (response: any) => {
        // Soporta respuesta envuelta en .data o directa
        const data = response?.data || response;
        this.appointment.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('The appointment could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  formatTime(hourStr?: string): string {
    if (!hourStr) return 'N/A';
    const hour = parseInt(hourStr, 10);
    if (isNaN(hour)) return hourStr;
    return `${hour.toString().padStart(2, '0')}:00`;
  }

  getStatusColor(status?: string): string {
    switch (status) {
      case 'PENDING': return '#FFB800';
      case 'ACCEPTED': return '#C8FF17';
      case 'REJECTED': return '#D600FF';
      case 'CANCELLED': return '#EF4444';
      case 'COMPLETED': return '#00E5FF';
      default: return '#97A0AA';
    }
  }

  getImageUrl(imageName: string): string {
    return this.appointmentService.getImageUrl(imageName);
  }

  /** Duración en horas: el API envía startTime/endTime como string (Prisma Decimal) o number */
  durationHrs(app: Appointment): number {
    return Number(app.endTime ?? 0) - Number(app.startTime ?? 0);
  }

  /** Reseña del cliente (1:1 con la cita): primera si existe */
  review(app: Appointment): Review | null {
    return app.reviews?.[0] ?? null;
  }

  /** Array de 5 posiciones para pintar las estrellas (true = llena) */
  stars(rating: number): boolean[] {
    const r = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
    return Array.from({ length: 5 }, (_, i) => i < r);
  }
}