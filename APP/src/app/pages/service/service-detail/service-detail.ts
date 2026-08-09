import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ServiceService } from '../../../core/services/service.service';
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
  private readonly serviceService = inject(ServiceService);

  service = signal<Service | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.error.set('The service ID is not valid.');
      return;
    }
    this.loadService(id);
  }

  loadService(id: number): void {
    this.loading.set(true);
    this.error.set(null);

    this.serviceService.obtenerPorId(id).subscribe({
      next: (response) => {
        this.service.set(response.data);
        this.loading.set(false);
        console.log(response.data)
      },
      error: () => {
        this.error.set('The service could not be loaded.');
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
        this.error.set('The service state could not be toggled.');
      },
    });
  }
}
