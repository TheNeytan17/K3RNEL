import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { form, FormField, required, email, minLength, maxLength } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { TranslocoModule } from '@jsverse/transloco';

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

  readonly registerForm = form(this.model, (path) => {
    required(path.fullName, { message: 'El nombre completo es obligatorio.' });
    minLength(path.fullName, 3, { message: 'El nombre debe tener al menos 3 caracteres.' });
    maxLength(path.fullName, 120, { message: 'El nombre no puede superar 120 caracteres.' });

    required(path.email, { message: 'El correo es obligatorio.' });
    email(path.email, { message: 'Ingresá un correo electrónico válido.' });

    required(path.phone, { message: 'El teléfono es obligatorio.' });
    minLength(path.phone, 8, { message: 'El teléfono debe tener al menos 8 caracteres.' });

    required(path.password, { message: 'La contraseña es obligatoria.' });
    minLength(path.password, 6, { message: 'La contraseña debe tener al menos 6 caracteres.' });
    maxLength(path.password, 255, { message: 'La contraseña no puede superar 255 caracteres.' });

    required(path.confirmPassword, { message: 'Debes confirmar la contraseña.' });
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
            err.error?.message ?? 'No fue posible completar el registro.'
          );
        },
      });
  }
}