import { Component, inject, signal } from '@angular/core'
import { Router }                    from '@angular/router'

import { ProfessionalProfileCreateDto, ProfessionalProfileUpdateDto } from '../../../core/models/professionalProfile.model'
import { ProfessionalProfileService }                                  from '../../../core/services/professionalProfile.service'
import { ProfessionalForm }                                            from '../../../shared/components/professional-form/professional-form'

@Component({
  selector:    'app-professional-profile-create-page',
  standalone:  true,
  imports:     [ProfessionalForm],
  templateUrl: './professional-create.html',
})
export class ProfessionalProfileCreatePage {

  private readonly router                     = inject(Router)
  private readonly professionalProfileService = inject(ProfessionalProfileService)

  saving = signal(false)
  error  = signal<string | null>(null)
  loading = signal(false)
  guardar(data: ProfessionalProfileCreateDto | ProfessionalProfileUpdateDto): void {
    this.saving.set(true)
    this.error.set(null)

    this.professionalProfileService
      .create(data as ProfessionalProfileCreateDto)
      .subscribe({
        next: () => {
          // ── Navegar al LISTADO, no de vuelta al form ──
          this.router.navigate(['/professional'])
        },
        error: () => {
          this.error.set('Could not register the professional profile. Please try again.')
          this.saving.set(false)
        },
        complete: () => {
          this.saving.set(false)
        },
      })
  }

  cancelar(): void {
    this.router.navigate(['/professionals'])
  }
}