import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'cp-pied-de-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pied-de-page.component.html',
  styleUrl: './pied-de-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiedDePageComponent {
  protected readonly annee = new Date().getFullYear();
}
