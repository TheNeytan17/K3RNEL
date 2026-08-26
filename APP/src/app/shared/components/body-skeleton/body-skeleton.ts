import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';

import { BodyPart } from '../../../core/models/bodyPart.model';

/** Ancla anatómica sobre el holograma, en % del contenedor. */
interface AnchorDef {
  x: number;
  y: number;
  /** Lado hacia el que sale la línea con el nombre de la parte. */
  side: 'left' | 'right';
}

/** Hotspot resuelto que consume la plantilla. */
interface SkeletonHotspot {
  part: BodyPart;
  count: number;
  selected: boolean;
  x: number;
  y: number;
  side: 'left' | 'right';
}

/**
 * Anclas anatómicas calibradas sobre BodyHologramTall.jpg (768×1536, cuerpo
 * de pie centrado, brazos a los costados). La clave es un fragmento en
 * minúsculas del nombre de la BodyPart.
 */
const ANATOMICAL_ANCHORS: ReadonlyArray<readonly [string, AnchorDef]> = [
  // Frontal cortex and ocular need ≥4% vertical gap: hotspot hit areas are
  // 24px tall and overlapped at smaller separations (640px stage).
  ['frontal cortex', { x: 50, y: 11.5, side: 'right' }],
  ['ocular', { x: 50, y: 16, side: 'left' }],
  ['operating system', { x: 50, y: 24, side: 'right' }],
  ['skeleton', { x: 50, y: 33, side: 'left' }],
  ['arms', { x: 73, y: 41, side: 'right' }],
  ['hands', { x: 23, y: 53.5, side: 'left' }],
  ['legs', { x: 63, y: 70, side: 'right' }],
];

@Component({
  selector: 'app-body-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoModule],
  templateUrl: './body-skeleton.html',
  styleUrl: './body-skeleton.scss',
})
export class BodySkeleton {
  /** Partes del cuerpo disponibles en el catálogo. */
  readonly partes = input.required<BodyPart[]>();

  /** Cantidad de implantes por id de parte del cuerpo. */
  readonly conteoPorParte = input<Map<number, number>>(new Map<number, number>());

  /** Id de la parte actualmente seleccionada. */
  readonly seleccionadaId = input<number | null>(null);

  /** Emite el id de la parte elegida sobre el holograma. */
  readonly parteElegida = output<number>();

  readonly hotspots = computed<SkeletonHotspot[]>(() => {
    const seleccionada = this.seleccionadaId();
    const conteo = this.conteoPorParte();
    let fallbackIndex = 0;

    return this.partes().map(part => {
      const def =
        resolverAnchor(part.name) ?? {
          x: 50,
          y: 76 + 7 * (fallbackIndex++ % 3),
          side: 'right' as const,
        };

      return {
        part,
        count: conteo.get(part.id) ?? 0,
        selected: seleccionada === part.id,
        x: def.x,
        y: def.y,
        side: def.side,
      };
    });
  });

  elegir(id: number): void {
    this.parteElegida.emit(id);
  }
}

/** Resuelve el ancla anatómica cuyo fragmento esté contenido en el nombre. */
function resolverAnchor(name: string): AnchorDef | null {
  const key = name.toLowerCase();
  for (const [fragment, def] of ANATOMICAL_ANCHORS) {
    if (key.includes(fragment)) {
      return { ...def };
    }
  }
  return null;
}
