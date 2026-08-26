import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import {
  FormField,
  disabled,
  form,
  maxLength,
  minLength,
  required,
} from '@angular/forms/signals';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { ROL } from '../../../core/models/rol.model';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UserService } from '../../../core/services/user.service';

interface UserUpdateFormModel {
  name: string;
  phone: string;
  role: ROL;
  state: boolean;
}

@Component({
  selector: 'app-user-update',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    TranslocoModule,
  ],
  templateUrl: './user-update.html',
  styleUrl: './user-update.scss',
})
export class UserUpdate implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly notificaciones = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  private readonly id = Number(this.route.snapshot.paramMap.get('id'));

  readonly roles: ROL[] = ['USER', 'ADMIN', 'PROFESSIONAL'];
  readonly usuarioSesion = this.authService.usuario;
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  // Usuario cargado desde el API; permite detectar la auto-edición.
  readonly usuarioEditado = signal<User | null>(null);

  // Auto-edición: si el administrador edita su propia cuenta, se bloquean
  // rol y estado para que no pueda degradarse a sí mismo por accidente.
  readonly esAutoedicion = computed(
    () => this.usuarioSesion()?.id === this.usuarioEditado()?.id,
  );

  readonly userModel = signal<UserUpdateFormModel>({
    name: '',
    phone: '',
    role: 'USER',
    state: true,
  });

  readonly userForm = form(this.userModel, (path) => {
    const requiredMessage = () =>
      this.transloco.translate('validation.required');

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

    // Auto-edición: rol y estado quedan deshabilitados a nivel de formulario
    // para que el administrador no pueda degradarse a sí mismo.
    disabled(path.role, () => this.esAutoedicion());
    disabled(path.state, () => this.esAutoedicion());
  });

  ngOnInit(): void {
    if (!this.id) {
      this.error.set(this.transloco.translate('userUpdate.errors.invalidId'));
      return;
    }
    this.cargarUsuario();
  }

  cargarUsuario(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.userService.obtenerPorId(this.id).subscribe({
      next: ({ data }) => {
        if (!data) {
          this.error.set(
            this.transloco.translate('userUpdate.errors.loadFailed'),
          );
          return;
        }
        this.usuarioEditado.set(data);
        this.prefill(data);
      },
      error: () => {
        this.error.set(
          this.transloco.translate('userUpdate.errors.loadFailed'),
        );
      },
      complete: () => {
        this.cargando.set(false);
      },
    });
  }

  private prefill(usuario: User): void {
    this.userModel.update((model) => ({
      ...model,
      name: usuario.name,
      phone: usuario.phone,
      role: usuario.role,
      state: usuario.state,
    }));
  }

  guardar(): void {
    if (this.guardando()) return;

    this.userForm.name().markAsTouched();
    this.userForm.phone().markAsTouched();
    if (
      this.userForm.name().invalid() ||
      this.userForm.phone().invalid()
    ) {
      return;
    }

    this.guardando.set(true);

    const { name, phone, role, state } = this.userModel();
    // En auto-edición no se envían role ni state: los controles están
    // deshabilitados y el backend tampoco debería recibirlos.
    const payload: Partial<Pick<User, 'name' | 'phone' | 'role' | 'state'>> = {
      name,
      phone,
    };
    if (!this.esAutoedicion()) {
      payload.role = role;
      payload.state = state;
    }

    this.userService
      .actualizarUsuario(this.id, payload)
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => {
          this.notificaciones.success(
            this.transloco.translate('userUpdate.toasts.saved'),
          );
          void this.router.navigate(['/users']);
        },
        error: (err) => {
          const msg =
            err.error?.message ??
            this.transloco.translate('userUpdate.toasts.error');
          this.notificaciones.error(msg);
        },
      });
  }

  cancelar(): void {
    void this.router.navigate(['/users']);
  }
}
