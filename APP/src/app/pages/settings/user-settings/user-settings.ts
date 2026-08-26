import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { finalize } from 'rxjs';
import {
  FormField,
  form,
  maxLength,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UserService } from '../../../core/services/user.service';

interface ProfileFormModel {
  name: string;
  phone: string;
}

interface PasswordFormModel {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

@Component({
  selector: 'app-user-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslocoModule,
  ],
  templateUrl: './user-settings.html',
  styleUrl: './user-settings.scss',
})
export class UserSettings implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly notificaciones = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly usuario = this.authService.usuario;
  readonly guardandoPerfil = signal(false);
  readonly guardandoPassword = signal(false);

  readonly profileModel = signal<ProfileFormModel>({ name: '', phone: '' });

  // Validation messages are resolved lazily at validation time so they
  // follow the active Transloco language.
  readonly profileForm = form(this.profileModel, (path) => {
    const requiredMessage = () => this.transloco.translate('validation.required');

    required(path.name, { message: requiredMessage });
    minLength(path.name, 2, {
      message: () => this.transloco.translate('validation.minLength', { n: 2 }),
    });
    maxLength(path.name, 80, {
      message: () => this.transloco.translate('validation.maxLength', { n: 80 }),
    });

    required(path.phone, { message: requiredMessage });
    minLength(path.phone, 6, {
      message: () => this.transloco.translate('validation.minLength', { n: 6 }),
    });
    maxLength(path.phone, 30, {
      message: () => this.transloco.translate('validation.maxLength', { n: 30 }),
    });
  });

  readonly passwordModel = signal<PasswordFormModel>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  readonly passwordForm = form(this.passwordModel, (path) => {
    const requiredMessage = () =>
      this.transloco.translate('validation.password.required');

    required(path.currentPassword, { message: requiredMessage });

    required(path.newPassword, { message: requiredMessage });
    minLength(path.newPassword, 8, {
      message: () => this.transloco.translate('validation.minLength', { n: 8 }),
    });
    maxLength(path.newPassword, 72, {
      message: () => this.transloco.translate('validation.maxLength', { n: 72 }),
    });

    required(path.confirmPassword, { message: requiredMessage });
    // Cross-field rule: reads the sibling newPassword field state inside the
    // validation computation so it re-runs reactively when it changes.
    validate(path.confirmPassword, ({ value }) => this.confirmMismatchError(value()));
  });

  /** Confirm-password error chain: equality with the sibling newPassword. */
  private confirmMismatchError(value: unknown) {
    const nuevaPassword = this.passwordForm?.newPassword()?.value();
    if (
      typeof value === 'string' &&
      value.length > 0 &&
      typeof nuevaPassword === 'string' &&
      value !== nuevaPassword
    ) {
      return {
        kind: 'confirmMismatch' as const,
        message: this.transloco.translate('settings.password.mismatch'),
      };
    }
    return undefined;
  }

  ngOnInit(): void {
    const usuarioActual = this.usuario();
    if (usuarioActual) {
      this.prefillPerfil(usuarioActual);
      return;
    }
    this.authService.obtenerPerfil().subscribe({
      next: (usuario) => {
        this.authService.actualizarUsuarioLocal(usuario);
        this.prefillPerfil(usuario);
      },
    });
  }

  private prefillPerfil(usuario: User): void {
    this.profileModel.update((model) => ({
      ...model,
      name: usuario.name,
      phone: usuario.phone,
    }));
  }

  guardarPerfil(): void {
    if (this.guardandoPerfil()) return;

    this.profileForm.name().markAsTouched();
    this.profileForm.phone().markAsTouched();
    if (
      this.profileForm.name().invalid() ||
      this.profileForm.phone().invalid()
    ) {
      return;
    }

    this.guardandoPerfil.set(true);

    const { name, phone } = this.profileModel();
    this.userService
      .actualizarPerfil({ name, phone })
      .pipe(finalize(() => this.guardandoPerfil.set(false)))
      .subscribe({
        next: ({ data }) => {
          if (data) {
            // El header y demás vistas reaccionan al signal de sesión.
            this.authService.actualizarUsuarioLocal(data);
          }
          this.notificaciones.success(
            this.transloco.translate('settings.toasts.profileSaved'),
          );
        },
        error: (err) => {
          const msg =
            err.error?.message ??
            this.transloco.translate('settings.errors.profileFailed');
          this.notificaciones.error(msg);
        },
      });
  }

  guardarPassword(): void {
    if (this.guardandoPassword()) return;

    this.passwordForm.currentPassword().markAsTouched();
    this.passwordForm.newPassword().markAsTouched();
    this.passwordForm.confirmPassword().markAsTouched();
    if (
      this.passwordForm.currentPassword().invalid() ||
      this.passwordForm.newPassword().invalid() ||
      this.passwordForm.confirmPassword().invalid()
    ) {
      return;
    }

    this.guardandoPassword.set(true);

    this.userService
      .cambiarPassword({
        currentPassword: this.passwordModel().currentPassword,
        newPassword: this.passwordModel().newPassword,
      })
      .pipe(finalize(() => this.guardandoPassword.set(false)))
      .subscribe({
        next: () => {
          this.notificaciones.success(
            this.transloco.translate('settings.toasts.passwordSaved'),
          );
          // Limpia los campos para no dejar credenciales en pantalla.
          this.passwordModel.set({
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });
        },
        error: (err) => {
          const msg =
            err.error?.message ??
            this.transloco.translate('settings.errors.passwordFailed');
          this.notificaciones.error(msg);
        },
      });
  }
}
