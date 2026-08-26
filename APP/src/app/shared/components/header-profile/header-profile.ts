import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

@Component({
  selector: 'app-profile-dropdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslocoModule],
  templateUrl: './header-profile.html',
  styleUrl: './header-profile.scss',
})
export class ProfileDropdown {
  private readonly authService = inject(AuthService);
  private readonly transloco = inject(TranslocoService);

  readonly logoutUser = output<void>();

  readonly usuario  = this.authService.usuario;
  readonly rol      = this.authService.rol;
  readonly esAdmin  = this.authService.isAdmin;

  /** Idioma activo como signal: re-traduce labels al cambiar de idioma */
  private readonly lang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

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
    this.lang(); // re-traducir al cambiar de idioma
    const rol = this.rol();
    if (rol === 'ADMIN')        return this.transloco.translate('header.profile.roles.admin');
    if (rol === 'PROFESSIONAL') return this.transloco.translate('header.profile.roles.professional');
    return this.transloco.translate('header.profile.roles.client');
  });

  cerrarSesion(): void {
    this.authService.logout();
    this.logoutUser.emit();
  }
}