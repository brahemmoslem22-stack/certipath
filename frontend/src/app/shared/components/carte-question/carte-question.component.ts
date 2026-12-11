import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { CorrectionQuestion, QuestionExamen } from '../../../core/models/exam.model';
import { IconeComponent } from '../icone/icone.component';

/**
 * Question de quiz.
 * - Mode examen : options sélectionnables.
 * - Mode correction (input « correction » renseigné) : bonne réponse et explications.
 */
@Component({
  selector: 'cp-carte-question',
  standalone: true,
  imports: [IconeComponent],
  templateUrl: './carte-question.component.html',
  styleUrl: './carte-question.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarteQuestionComponent {
  readonly question = input.required<QuestionExamen>();
  readonly numero = input.required<number>();
  readonly total = input.required<number>();
  readonly reponse = input<number | null>(null);
  readonly marquee = input<boolean>(false);
  readonly correction = input<CorrectionQuestion | null>(null);

  readonly choisir = output<number>();

  protected classeOption(optionId: number): string {
    const c = this.correction();
    if (!c) return this.reponse() === optionId ? 'choisie' : '';
    if (optionId === c.optionCorrecteId) return 'correcte';
    if (optionId === c.optionChoisieId) return 'fausse';
    return '';
  }
}
