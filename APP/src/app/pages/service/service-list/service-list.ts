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
import { C } from '@angular/cdk/keycodes';
import { Service } from '../../../core/models/service.model';
import { ServiceService } from '../../../core/services/service.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-service-list',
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
  templateUrl: './service-list.html',
  styleUrl: './service-list.scss',
})

export class ServiceList {
  private readonly serviceService = inject(ServiceService);
  private readonly transloco = inject(TranslocoService);
  private readonly auth = inject(AuthService);
  //Listado de servicios
  services = signal<Service[]>([]);
  //Filtro de busqueda
  search = signal('');
  //Booleano que indica si el API da respuesta
  loading = signal(false);
  //Error del API
  error = signal<string | null>(null);
  //State
  state = signal<boolean | null>(null);
  //Mode
  mode = signal<string | null>(null);
  //Price
  price = signal<number | null>(null);

  ngOnInit(): void {
    this.loadServices();
  }

  loadServices(): void {
    this.loading.set(true);
    this.error.set(null);

    this.serviceService.listar().subscribe({
      next: (response) => {
        console.log(response)
        this.services.set(response.data);
        this.loading.set(false);
        console.log('Services loaded:', response.data);
      },
      error: () => {
        this.error.set(this.transloco.translate('service.list.error.loadFailed'));
        this.loading.set(false);
      },
    });
  }

  FilterServices = computed(() => {
    const texto = this.search().trim().toLowerCase();
    const stateSeleccionado = this.state();
    const modeSeleccionado = this.mode();
    const priceSeleccionado = this.price();
    // Alcance: un PROFESSIONAL solo visualiza los servicios de su propio perfil.
    const esProfesional = this.auth.isProfesional();
    const idUsuarioActual = this.auth.usuario()?.id;

    return this.services().filter((service) => {
      // Primera etapa del pipeline: alcance por propiedad (antes de búsqueda,
      // estado y precio) para que contador, vacío y filtros usen el conjunto ya acotado.
      if (esProfesional && service.professionalProfile?.idUser !== idUsuarioActual) {
        return false;
      }
      const name = service.name?.toLowerCase() ?? '';
      const coincideTexto = texto.length === 0 || name.includes(texto);
      const coincideState = stateSeleccionado === null || service.state === stateSeleccionado;
      const coincideMode = modeSeleccionado === null || service.mode === modeSeleccionado;
      const coincidePrice = priceSeleccionado === null || service.basePrice <= priceSeleccionado;
      return coincideTexto && coincideState && coincideMode && coincidePrice;
    });
  });

  totalServices = computed(() => this.FilterServices().length);

  /**
   * El toggle de estado solo se muestra para ADMIN o para el profesional
   * dueño del servicio (la API igualmente lo valida server-side).
   */
  puedeAlternarEstado(service: Service): boolean {
    if (this.auth.isAdmin()) return true;
    return service.professionalProfile?.idUser === this.auth.usuario()?.id;
  }

  clearFilters(): void {
    this.search.set('');
    this.state.set(null);
    this.mode.set(null);
    this.price.set(null);
  }

  toggleState(id: number): void {
    this.serviceService.toggleState(id).subscribe({
      next: (response) => {
        console.log(response)
        this.loading.set(false);
        this.ngOnInit();
      },
      error: () => {
        this.error.set(this.transloco.translate('service.list.error.loadFailed'));
        this.loading.set(false);
      },
    });
  }
}
