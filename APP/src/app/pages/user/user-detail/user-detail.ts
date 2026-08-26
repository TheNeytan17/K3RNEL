import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { User } from '../../../core/models/user.model';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-user-detail',
    imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule,
  ],
  templateUrl: './user-detail.html',
  styleUrl: './user-detail.scss',
})
export class UserDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly userService = inject(UserService);
  private readonly transloco = inject(TranslocoService);

  user = signal<User | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.error.set(this.transloco.translate('user.detail.error.invalidId'));
      return;
    }
    this.loadUser(id);
  }

  loadUser(id: number): void {
    this.loading.set(true);
    this.error.set(null);

    this.userService.obtenerPorId(id).subscribe({
      next: (response) => {
        this.user.set(response.data);
        this.loading.set(false);
        console.log(response.data)
      },
      error: () => {
        this.error.set(this.transloco.translate('user.detail.error.loadFailed'));
        this.loading.set(false);
      },
    });
  }

  toggleState(id: number): void {
    this.userService.toggleState(id).subscribe({
      next: (response) => {
        if (this.user()) {
          this.user.set({ ...this.user()!, state: response.data.state });
        }
      },
      error: () => {
        this.error.set(this.transloco.translate('user.detail.error.toggleFailed'));
      },
    });
  }
}
