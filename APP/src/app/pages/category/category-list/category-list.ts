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
import { Category } from '../../../core/models/category.model';

@Component({
  selector: 'app-category-list',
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
  templateUrl: './category-list.html',
  styleUrl: './category-list.scss',
})

export class CategoryList {
  private readonly categoryService = inject(CategoryService);
  private readonly transloco = inject(TranslocoService);
  //Listado de categorias
  categories = signal<Category[]>([]);
  //Filtro de busqueda
  search = signal('');
  //Booleano que indica si el API da respuesta
  loading = signal(false);
  //Error del API
  error = signal<string | null>(null);
  //State
  state = signal<boolean | null>(null);

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading.set(true);
    this.error.set(null);

    this.categoryService.listar().subscribe({
      next: (response) => {
        console.log(response)
        this.categories.set(response.data);
        this.loading.set(false);
        console.log('Categories loaded:', response.data);
      },
      error: () => {
        this.error.set(this.transloco.translate('category.list.errors.load'));
        this.loading.set(false);
      },
    });
  }

  FilterCategories = computed(() => {
    const texto = this.search().trim().toLowerCase();
    const stateSeleccionado = this.state()
    return this.categories().filter((category) => {
      //Filter by Name
      const name = category.name?.toLowerCase() ?? '';
      const coincideTexto =
        texto.length === 0 ||
        name.includes(texto)
      //Filter by State
      const CoincideState =
        stateSeleccionado === null ||
        stateSeleccionado === undefined ||
        category.state === stateSeleccionado

      return coincideTexto && CoincideState;
    });
  });

  totalCategories = computed(() => this.FilterCategories().length);

  clearFilters(): void {
    this.search.set('');
    this.state.set(null);
  }

  toggleState(id: number): void {
    this.categoryService.toggleState(id).subscribe({
      next: (response) => {
        console.log(response)
        this.loading.set(false);
        this.ngOnInit();
      },
      error: () => {
        this.error.set(this.transloco.translate('category.list.errors.load'));
        this.loading.set(false);
      },
    });
  }
}
