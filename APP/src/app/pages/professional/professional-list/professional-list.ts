import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { RouterLink } from '@angular/router';

//Services
import { C } from '@angular/cdk/keycodes';
import { ProfessionalProfile } from '../../../core/models/professionalProfile.model';
import { ProfessionalProfileService } from '../../../core/services/professionalProfile.service';

@Component({
  selector: 'app-professional-profile-list',
  imports: [
    FormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    TranslocoModule,
  ],
  templateUrl: './professional-list.html',
  styleUrl: './professional-list.scss',
})

export class ProfessionalProfileList {
  private readonly professionalProfileService = inject(ProfessionalProfileService);
  private readonly transloco = inject(TranslocoService);
  //Listado de perfiles profesionales
  professionalProfiles = signal<ProfessionalProfile[]>([]);
  //Filtro de busqueda
  search = signal('');
  //Booleano que indica si el API da respuesta
  loading = signal(false);
  //Error del API
  error = signal<string | null>(null);
  //State
  state = signal<boolean | null>(null);
  //Mode
  mode = signal<string | null>(null);

  ngOnInit(): void {
    this.loadProfessionalProfiles();
  }

  loadProfessionalProfiles(): void {
    this.loading.set(true);
    this.error.set(null);

    this.professionalProfileService.listar().subscribe({
      next: (response) => {
        console.log(response)
        this.professionalProfiles.set(response.data);
        this.loading.set(false);
        console.log('Professional profiles loaded:', response.data);
      },
      error: () => {
        this.error.set(this.transloco.translate('professional.list.errors.load'));
        this.loading.set(false);
      },
    });
  }

  FilterProfessionalProfiles = computed(() => {
    const texto = this.search().trim().toLowerCase();
    const stateSeleccionado = this.state();
    const modeSeleccionado = this.mode();

    return this.professionalProfiles().filter((profile) => {
      const name = profile.user.name?.toLowerCase() ?? '';
      const coincideTexto = texto.length === 0 || name.includes(texto);
      const coincideState = stateSeleccionado === null || profile.isAvailable === stateSeleccionado;
      const coincideMode = modeSeleccionado === null || profile.mode === modeSeleccionado;
      return coincideTexto && coincideState && coincideMode;
    });
  });

  totalProfessionalProfiles = computed(() => this.FilterProfessionalProfiles().length);

  clearFilters(): void {
    this.search.set('');
    this.state.set(null);
    this.mode.set(null);
  }

  toggleState(id: number): void {
    this.professionalProfileService.toggleState(id).subscribe({
      next: (response) => {
        console.log(response)
        this.loading.set(false);
        this.ngOnInit();
      },
      error: () => {
        this.error.set(this.transloco.translate('professional.list.errors.load'));
        this.loading.set(false);
      },
    });
  }

  getImageUrl(imageName: string): string {
    return this.professionalProfileService.getImageUrl(imageName);
  }
}
