import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ProfessionalProfile } from '../../../core/models/professionalProfile.model';
import { ProfessionalProfileService } from '../../../core/services/professionalProfile.service';

@Component({
  selector: 'app-professional-detail',
    imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule,
  ],
  templateUrl: './professional-detail.html',
  styleUrl: './professional-detail.scss',
})
export class ProfessionalDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly professionalProfileService = inject(ProfessionalProfileService);
  private readonly transloco = inject(TranslocoService);

  professionalProfile = signal<ProfessionalProfile | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.error.set(this.transloco.translate('professional.detail.error.invalidId'));
      return;
    }
    this.loadProfessionalProfile(id);
  }

  loadProfessionalProfile(id: number): void {
    this.loading.set(true);
    this.error.set(null);

    this.professionalProfileService.obtenerPorId(id).subscribe({
      next: (response) => {
        this.professionalProfile.set(response.data);
        this.loading.set(false);
        console.log(response.data)
      },
      error: () => {
        this.error.set(this.transloco.translate('professional.detail.error.loadFailed'));
        this.loading.set(false);
      },
    });
  }

  toggleState(id: number): void {
    this.professionalProfileService.toggleState(id).subscribe({
      next: (response) => {
        if (this.professionalProfile()) {
          this.professionalProfile.set({ ...this.professionalProfile()!, isAvailable: response.data.isAvailable });
        }
      },
      error: () => {
        this.error.set(this.transloco.translate('professional.detail.error.toggleFailed'));
      },
    });
  }

  getImageUrl(imageName: string): string {
    return this.professionalProfileService.getImageUrl(imageName);
  }
}
