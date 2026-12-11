import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  LIBELLES_DOMAINE,
  LIBELLES_NIVEAU,
  type Certification,
} from '../../../core/models/certification.model';
import { IconeComponent } from '../icone/icone.component';

@Component({
  selector: 'cp-carte-certification',
  standalone: true,
  imports: [RouterLink, DecimalPipe, IconeComponent],
  templateUrl: './carte-certification.component.html',
  styleUrl: './carte-certification.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarteCertificationComponent {
  readonly certification = input.required<Certification>();
  /** Lien de destination : fiche (par défaut) ou examen blanc. */
  readonly destination = input<'fiche' | 'examen'>('fiche');

  protected readonly domaine = computed(() => LIBELLES_DOMAINE[this.certification().domaine]);
  protected readonly niveau = computed(() => LIBELLES_NIVEAU[this.certification().niveau]);
  protected readonly validite = computed(() => {
    const v = this.certification().validiteAns;
    return v === null ? 'sans expiration' : `validité ${v} an${v > 1 ? 's' : ''}`;
  });
  protected readonly lien = computed(() =>
    this.destination() === 'examen'
      ? ['/examens', this.certification().id]
      : ['/certifications', this.certification().id],
  );
}
