import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { form, FormField, required, email, minLength } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { LoginRequest } from '../../../core/models/user.model';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FormField,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule,
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  readonly ocultarPassword = signal(true);
  readonly enviando = signal(false);
  readonly errorServidor = signal<string | null>(null);
  readonly model = signal<LoginRequest>({ email: '', password: '' });

  // Validation messages are resolved lazily at validation time so they
  // follow the active Transloco language.
  readonly loginForm = form(this.model, (path) => {
    required(path.email, {
      message: () => this.transloco.translate('validation.email.required'),
    });
    email(path.email, {
      message: () => this.transloco.translate('validation.email.invalid'),
    });
    required(path.password, {
      message: () => this.transloco.translate('validation.password.required'),
    });
    minLength(path.password, 6, {
      message: () => this.transloco.translate('validation.password.min_length'),
    });
  });

  submit(): void {
    if (this.loginForm().invalid()) return;

    this.enviando.set(true);
    this.errorServidor.set(null);

    this.authService
      .login(this.model())
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          const returnUrl =
            this.route.snapshot.queryParamMap.get('returnUrl') ?? '/inicio';
          void this.router.navigateByUrl(returnUrl);
        },
        error: (err) => {
          this.errorServidor.set(
            err.error?.message ??
              this.transloco.translate('auth.login.error.generic')
          );
        },
      });
  }
}