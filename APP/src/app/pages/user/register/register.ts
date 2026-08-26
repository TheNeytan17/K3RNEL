import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { form, FormField, required, email, minLength, maxLength } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

interface RegisterModel {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
}

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FormField,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule,
  ],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  readonly ocultarPassword = signal(true);
  readonly ocultarConfirm = signal(true);
  readonly enviando = signal(false);
  readonly errorServidor = signal<string | null>(null);
  readonly exitoso = signal(false);

  readonly model = signal<RegisterModel>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
  });

  // Validation messages are resolved lazily at validation time so they
  // follow the active Transloco language. Common rules reuse the shared
  // validation.* namespace; field-specific ones live in auth.register.validations.
  readonly registerForm = form(this.model, (path) => {
    required(path.fullName, {
      message: () => this.transloco.translate('auth.register.validations.fullNameRequired'),
    });
    minLength(path.fullName, 3, {
      message: () => this.transloco.translate('auth.register.validations.fullNameMinLength'),
    });
    maxLength(path.fullName, 120, {
      message: () => this.transloco.translate('auth.register.validations.fullNameMaxLength'),
    });

    required(path.email, {
      message: () => this.transloco.translate('validation.email.required'),
    });
    email(path.email, {
      message: () => this.transloco.translate('validation.email.invalid'),
    });

    required(path.phone, {
      message: () => this.transloco.translate('auth.register.validations.phoneRequired'),
    });
    minLength(path.phone, 8, {
      message: () => this.transloco.translate('auth.register.validations.phoneMinLength'),
    });

    required(path.password, {
      message: () => this.transloco.translate('validation.password.required'),
    });
    minLength(path.password, 6, {
      message: () => this.transloco.translate('validation.password.min_length'),
    });
    maxLength(path.password, 255, {
      message: () => this.transloco.translate('auth.register.validations.passwordMaxLength'),
    });

    required(path.confirmPassword, {
      message: () => this.transloco.translate('auth.register.validations.confirmPasswordRequired'),
    });
  });

  get passwordMismatch(): boolean {
    const m = this.model();
    return (
      this.registerForm.confirmPassword().touched() &&
      m.confirmPassword.length > 0 &&
      m.password !== m.confirmPassword
    );
  }

  submit(): void {
    if (this.registerForm().invalid()) return;

    const m = this.model();
    if (m.password !== m.confirmPassword) return;

    this.enviando.set(true);
    this.errorServidor.set(null);

    this.authService
      .registrar({
        fullName: m.fullName,
        email: m.email,
        password: m.password,
        phone: m.phone,
      } as any)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => {
          this.exitoso.set(true);
          setTimeout(() => void this.router.navigate(['/login']), 2000);
        },
        error: (err) => {
          this.errorServidor.set(
            err.error?.message ??
              this.transloco.translate('auth.register.error.generic')
          );
        },
      });
  }
}