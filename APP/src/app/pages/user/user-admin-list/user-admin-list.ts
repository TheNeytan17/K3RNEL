import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { RouterLink } from '@angular/router';

//Services
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { C } from '@angular/cdk/keycodes';
import { ROL } from '../../../core/models/rol.model';

@Component({
  selector: 'app-user-admin-list',
  imports: [
    FormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    TranslocoModule,
  ],
  templateUrl: './user-admin-list.html',
  styleUrl: './user-admin-list.scss',
})

export class UserAdminList {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly transloco = inject(TranslocoService);
  //Acceso de administrador (controla la acción Editar en las tarjetas)
  readonly isAdmin = this.authService.isAdmin;
  //Listado de usuarios
  users = signal<User[]>([]);
  //Filtro de busqueda
  search = signal('');
  //Rol seleccionado
  role = signal<ROL | null>(null);
  //Booleano que indica si el API da respuesta
  loading = signal(false);
  //Error del API
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);

    this.userService.listar().subscribe({
      next: (response) => {
        console.log(response)
        this.users.set(response.data);
        this.loading.set(false);
        console.log('Users loaded:', response.data);
      },
      error: () => {
        this.error.set(this.transloco.translate('user.list.errors.load'));
        this.loading.set(false);
      },
    });
  }

  FilterUsers = computed(() => {
    const texto = this.search().trim().toLowerCase();
    const roleIdSeleccionado = this.role()
    return this.users().filter((user) => {
      //Filter by Name
      const name = user.name?.toLowerCase() ?? '';
      const coincideTexto =
        texto.length === 0 ||
        name.includes(texto)
      //Filter by Role
      const CoincideRole =
        roleIdSeleccionado === null ||
        roleIdSeleccionado === undefined ||
        user.role === roleIdSeleccionado

      return coincideTexto && CoincideRole;
    });
  });

  totalFiltrados = computed(() => this.FilterUsers().length);

  clearFilters(): void {
    this.search.set('');
    this.role.set(null);
  }

  toggleState(id: number): void {
    this.userService.toggleState(id).subscribe({
      next: (response) => {
        console.log(response)
        this.loading.set(false);
        this.ngOnInit();
      },
      error: () => {
        this.error.set(this.transloco.translate('user.list.errors.load'));
        this.loading.set(false);
      },
    });
  }
}
