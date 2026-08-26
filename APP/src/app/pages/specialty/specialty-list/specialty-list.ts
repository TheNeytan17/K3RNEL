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
import { CategoryService } from '../../../core/services/category.service';
import { C } from '@angular/cdk/keycodes';
import { Specialty } from '../../../core/models/specialty.model';
import { SpecialtyService } from '../../../core/services/specialty.service';

@Component({
  selector: 'app-specialty-list',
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
  templateUrl: './specialty-list.html',
  styleUrl: './specialty-list.scss',
})

export class SpecialtyList {
  private readonly specialtyService = inject(SpecialtyService);
  private readonly transloco = inject(TranslocoService);
  //Listado de especialidades
  categories = signal<Specialty[]>([]);
  //Filtro de busqueda
  search = signal('');
  //Booleano que indica si el API da respuesta
  loading = signal(false);
  //Error del API
  error = signal<string | null>(null);
  //State
  state = signal<boolean | null>(null);

  ngOnInit(): void {
    this.loadSpecialties();
  }

  loadSpecialties(): void {
    this.loading.set(true);
    this.error.set(null);

    this.specialtyService.listar().subscribe({
      next: (response) => {
        console.log(response)
        this.categories.set(response.data);
        this.loading.set(false);
        console.log('Specialties loaded:', response.data);
      },
      error: () => {
        this.error.set(this.transloco.translate('specialty.list.errors.load'));
        this.loading.set(false);
      },
    });
  }

  FilterSpecialties = computed(() => {
    const texto = this.search().trim().toLowerCase();
    const stateSeleccionado = this.state()
    return this.categories().filter((specialty) => {
      //Filter by Name
      const name = specialty.name?.toLowerCase() ?? '';
      const coincideTexto =
        texto.length === 0 ||
        name.includes(texto)
      //Filter by State
      const CoincideState =
        stateSeleccionado === null ||
        stateSeleccionado === undefined ||
        specialty.state === stateSeleccionado

      return coincideTexto && CoincideState;
    });
  });

  totalSpecialties = computed(() => this.FilterSpecialties().length);

  clearFilters(): void {
    this.search.set('');
    this.state.set(null);
  }

  toggleState(id: number): void {
    this.specialtyService.toggleState(id).subscribe({
      next: (response) => {
        console.log(response)
        this.loading.set(false);
        this.ngOnInit();
      },
      error: () => {
        this.error.set(this.transloco.translate('specialty.list.errors.load'));
        this.loading.set(false);
      },
    });
  }
}
