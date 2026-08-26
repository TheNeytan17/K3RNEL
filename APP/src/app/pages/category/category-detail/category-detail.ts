import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CategoryService } from '../../../core/services/category.service';
import { Category } from '../../../core/models/category.model';

@Component({
  selector: 'app-category-detail',
    imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule,
  ],
  templateUrl: './category-detail.html',
  styleUrl: './category-detail.scss',
})
export class CategoryDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly categoryService = inject(CategoryService);
  private readonly transloco = inject(TranslocoService);

  category = signal<Category | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.error.set(this.transloco.translate('category.detail.error.invalidId'));
      return;
    }
    this.loadCategory(id);
  }

  loadCategory(id: number): void {
    this.loading.set(true);
    this.error.set(null);

    this.categoryService.obtenerPorId(id).subscribe({
      next: (response) => {
        this.category.set(response.data);
        this.loading.set(false);
        console.log(response.data)
      },
      error: () => {
        this.error.set(this.transloco.translate('category.detail.error.loadFailed'));
        this.loading.set(false);
      },
    });
  }

  toggleState(id: number): void {
    this.categoryService.toggleState(id).subscribe({
      next: (response) => {
        if (this.category()) {
          this.category.set({ ...this.category()!, state: response.data.state });
        }
      },
      error: () => {
        this.error.set(this.transloco.translate('category.detail.error.toggleFailed'));
      },
    });
  }
}
