import { Component, inject, signal } from '@angular/core'
import { Router }                    from '@angular/router'

import { ProfessionalProfileCreateDto, ProfessionalProfileUpdateDto } from '../../../core/models/professionalProfile.model'
import { ProfessionalProfileService }                                  from '../../../core/services/professionalProfile.service'
import { ProfessionalForm }                                            from '../../../shared/components/professional-form/professional-form'
import { TranslocoModule, TranslocoService }                           from '@jsverse/transloco'

@Component({
  selector:    'app-professional-profile-create-page',
  standalone:  true,
  imports:     [ProfessionalForm, TranslocoModule],
  templateUrl: './professional-create.html',
})
export class ProfessionalProfileCreatePage {

  private readonly router                     = inject(Router)
  private readonly professionalProfileService = inject(ProfessionalProfileService)
  private readonly transloco                  = inject(TranslocoService)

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
          this.error.set(this.transloco.translate('professional.create.submitError'))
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