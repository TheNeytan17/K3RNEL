import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LanguageToggle } from '../../shared/components/language-toggle/languag-toggle';
import { AuthService } from '../../core/services/auth.service';
import { ProfileDropdown } from '../../shared/components/header-profile/header-profile';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    TranslocoModule,
    LanguageToggle,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatBadgeModule,
    MatDividerModule,
    MatTooltipModule,
    ProfileDropdown,
  ],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private readonly authService = inject(AuthService);
  readonly menuAbierto = signal(false);

  // ── Outputs ───────────────────────────────────────────────
  readonly loginClient = output<void>();
  readonly loginAdmin = output<void>();
  readonly logoutUser = output<void>();

  // ── Auth state ────────────────────────────────────────────
  readonly usuario = this.authService.usuario;
  readonly autenticado = this.authService.autenticado;
  readonly cargandoSesion = this.authService.cargandoSesion;
  readonly sesionInicializada = this.authService.sesionInicializada;
  readonly rol = this.authService.rol;
  readonly esAdmin = this.authService.isAdmin;

  // ── Computed ──────────────────────────────────────────────
  readonly nombreRol = computed(() => {
    const rol = this.rol();
    if (rol === 'ADMIN') return 'Admin';
    if (rol === 'USER') return 'Client';
    if (rol === 'PROFESSIONAL') return 'Profesional';
    return 'Usuario';
  });

  readonly iniciales = computed(() => {
    const nombre = this.usuario()?.name?.trim();
    if (!nombre) return 'US';
    return nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte.charAt(0).toUpperCase())
      .join('');
  });

  // ── Methods ───────────────────────────────────────────────
  cerrarSesion(): void {
    this.authService.logout();
    this.logoutUser.emit();
  }

  toggleMenu(): void {
    this.menuAbierto.update(v => !v);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  // ── Computed para la clase CSS del pill según rol ─────────────
  readonly pillClass = computed(() => {
    const rol = this.rol();
    if (rol === 'PROFESSIONAL') return 'at-pill at-pill--pro';
    if (rol === 'USER') return 'at-pill at-pill--user';
    return 'at-pill'; // admin por defecto
  });

}