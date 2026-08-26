import { Component, inject, signal } from '@angular/core'
import { ActivatedRoute, Router } from '@angular/router'
import { forkJoin } from 'rxjs'
import { ProfessionalForm } from '../../../shared/components/professional-form/professional-form'
import { ProfessionalProfile, ProfessionalProfileCreateDto, ProfessionalProfileUpdateDto } from '../../../core/models/professionalProfile.model'
import { ProfessionalProfileService } from '../../../core/services/professionalProfile.service'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'

@Component({
    selector: 'app-professional-edit-page',
    standalone: true,
    imports: [ProfessionalForm, TranslocoModule],
    templateUrl: './professional-update.html',
    styleUrls: ['./professional-update.scss'],
})
export class ProfessionalUpdatePage {
    private readonly route = inject(ActivatedRoute)
    private readonly router = inject(Router)
    private readonly professionalProfileService = inject(ProfessionalProfileService)
    private readonly transloco = inject(TranslocoService)
    professionalProfile = signal<ProfessionalProfile | null>(null)
    loading = signal(true)
    saving = signal(false)
    error = signal<string | null>(null)
    private readonly id = Number(this.route.snapshot.paramMap.get('id'))
    constructor() {
        this.cargarDatosFormulario()
    }
    cargarDatosFormulario() {
        if (!this.id) {
            this.error.set(this.transloco.translate('professional.update.invalidId'))
            this.loading.set(false)
            return
        }
        this.loading.set(true)
        this.error.set(null)
        forkJoin({
            professionalProfile: this.professionalProfileService.obtenerPorId(this.id),
        }).subscribe({
            next: ({ professionalProfile }) => {
                this.professionalProfile.set(professionalProfile.data)
            },
            error: () => {
                this.error.set(this.transloco.translate('professional.update.loadError'))
            },
            complete: () => {
                this.loading.set(false)
            },
        })
    }
    guardar(data: ProfessionalProfileCreateDto | ProfessionalProfileUpdateDto) {
        if (!this.id) return
        this.saving.set(true)
        this.error.set(null)
        console.log("Data: ", data)
        this.professionalProfileService
            .update(this.id, data as ProfessionalProfileUpdateDto)
            .subscribe({
                next: () => {
                    this.router.navigate(['/professional/', this.id])
                },
                error: () => {
                    this.error.set(this.transloco.translate('professional.update.saveFailed'))
                },
                complete: () => {
                    this.saving.set(false)
                },
            })
    }
    cancelar() {
        this.router.navigate(['/professional'])
    }
}