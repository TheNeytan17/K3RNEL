import {
  Component,
  computed,
  inject,
  signal,
} from '@angular/core'
import { RouterOutlet } from '@angular/router'
import {
  Header,
  MenuItem,
} from '../header/header'
import { Footer } from '../footer/footer'
import { ROL } from '../../core/models/rol.model'
@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    Header,
    Footer,
  ],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout {
  /*
   * Menú principal   *
   */
  readonly publicMenu: MenuItem[] = [
    {
      label: 'Inicio',
      path: '/',
      icon: 'home',
    },
    {
      label: 'Catálogo',
      path: '/videojuegos',
      icon: 'sports_esports',
    },
    {
      label: 'Ofertas',
      path: '/ofertas',
      icon: 'local_offer',
    },
    {
      label: 'Mis órdenes',
      path: '/ordenes',
      icon: 'receipt_long',
      roles: [
        'ADMIN',
        'PROFESSIONAL',
        'USER'
      ],
    },
  ]
  readonly adminMaintenanceMenu: MenuItem[] = [
    {
      label: 'Videojuegos',
      path: '/admin/videojuegos',
      icon: 'sports_esports',
      roles: ['ADMIN'],
    },
    {
      label: 'Categorías',
      path: '/admin/categorias',
      icon: 'category',
      roles: ['ADMIN'],
    },
    {
      label: 'Plataformas',
      path: '/admin/plataformas',
      icon: 'devices',
      roles: ['ADMIN'],
    },
  ]
  readonly adminManagementMenu: MenuItem[] = [
    {
      label: 'Órdenes',
      path: '/admin/ordenes',
      icon: 'shopping_bag',
      roles: ['ADMIN'],
    },
    {
      label: 'Usuarios',
      path: '/admin/usuarios',
      icon: 'manage_accounts',
      roles: ['ADMIN'],
    },
    {
      label: 'Reportes',
      path: '/admin/reportes',
      icon: 'bar_chart',
      roles: ['ADMIN'],
    },
  ]
}