import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';
import { TranslocoModule } from '@jsverse/transloco';

@Component({
  selector: 'app-profile-dropdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslocoModule],
  templateUrl: './header-profile.html',
  styleUrl: './header-profile.scss',
})
export class ProfileDropdown {
  private readonly authService = inject(AuthService);

  readonly logoutUser = output<void>();

  readonly usuario  = this.authService.usuario;
  readonly rol      = this.authService.rol;
  readonly esAdmin  = this.authService.isAdmin;

  readonly iniciales = computed(() => {
    const nombre = this.usuario()?.name?.trim();
    if (!nombre) return 'US';
    return nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p.charAt(0).toUpperCase())
      .join('');
  });

  readonly nombreRol = computed(() => {
    const rol = this.rol();
    if (rol === 'ADMIN')        return 'Admin';
    if (rol === 'PROFESSIONAL') return 'Profesional';
    return 'Client';
  });

  cerrarSesion(): void {
    this.authService.logout();
    this.logoutUser.emit();
  }
}