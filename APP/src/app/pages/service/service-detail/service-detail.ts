import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ServiceService } from '../../../core/services/service.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Service } from '../../../core/models/service.model';

@Component({
  selector: 'app-service-detail',
    imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule
  ],
  templateUrl: './service-detail.html',
  styleUrl: './service-detail.scss',
})
export class ServiceDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly serviceService = inject(ServiceService);
  private readonly auth = inject(AuthService);
  private readonly notificaciones = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  service = signal<Service | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.error.set(this.transloco.translate('service.detail.error.invalidId'));
      return;
    }
    this.loadService(id);
  }

  loadService(id: number): void {
    this.loading.set(true);
    this.error.set(null);

    this.serviceService.obtenerPorId(id).subscribe({
      next: (response) => {
        const data = response.data;

        // ── OWNER CHECK (espejo del guard de service-update) ──────────
        // Un PROFESSIONAL solo puede ver el detalle de servicios de su propio
        // perfil; cualquier otro caso redirige sin renderizar los datos.
        const esPropietario =
          data?.professionalProfile?.idUser === this.auth.usuario()?.id;

        if (this.auth.isProfesional() && !esPropietario) {
          this.loading.set(false);
          this.notificaciones.warning(
            this.transloco.translate('service.update.notOwner'),
          );
          void this.router.navigate(['/service']);
          return;
        }

        this.service.set(data);
        this.loading.set(false);
        console.log(response.data)
      },
      error: () => {
        this.error.set(this.transloco.translate('service.detail.error.loadFailed'));
        this.loading.set(false);
      },
    });
  }

  toggleState(id: number): void {
    this.serviceService.toggleState(id).subscribe({
      next: (response) => {
        if (this.service()) {
          this.service.set({ ...this.service()!, state: response.data.state });
        }
      },
      error: () => {
        this.error.set(this.transloco.translate('service.detail.error.toggleFailed'));
      },
    });
  }
}
