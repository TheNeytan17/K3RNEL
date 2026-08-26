import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { AuthService } from '../../core/services/auth.service';
import { ROL } from '../../core/models/rol.model';

@Component({
  selector: 'app-perfil',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    MatIconModule,
    MatTooltipModule,
    TranslocoModule,
  ],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  readonly usuario = this.authService.usuario;

  /** Idioma activo como signal: re-traduce labels al cambiar de idioma */
  private readonly lang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

  /**
   * Obtiene las iniciales del usuario para el avatar.
   */
  readonly iniciales = computed(() => {
    const nombre = this.usuario()?.name?.trim();
    if (!nombre) {
      return 'US';
    }
    return nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte.charAt(0).toUpperCase())
      .join('');
  });

  readonly rolDescripcion = computed(() => {
    this.lang(); // re-traducir al cambiar de idioma
    const role = this.usuario()?.role;
    switch (role) {
      case 'ADMIN':
        return this.transloco.translate('profile.roles.admin');
      case 'USER':
        return this.transloco.translate('profile.roles.client');
      default:
        return this.transloco.translate('profile.roles.fallback');
    }
  });

  readonly rolPillClass = computed(() => {
    const rol = this.usuario()?.role;
    if (rol === 'ADMIN') return 'pp-role-pill pp-role-pill--admin';
    if (rol === 'PROFESSIONAL') return 'pp-role-pill pp-role-pill--pro';
    return 'pp-role-pill';
  });


  readonly esAdministrador = computed(
    () => this.usuario()?.role === 'ADMIN',
  );


  readonly iconoRol = computed(() =>
    this.esAdministrador() ? 'admin_panel_settings' : 'person',
  );

  cerrarSesion(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }

  regresarAlInicio(): void {
    void this.router.navigate(['/inicio']);
  }
}
