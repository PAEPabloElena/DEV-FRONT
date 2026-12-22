import { Component, afterNextRender, inject, signal } from '@angular/core';
import { PartidoArrow, PartidosArrowResumen, ResultadosService } from '../../services/resultados.service';
import { UiButton } from '../../shared/components';

@Component({
  selector: 'app-arrow-matches',
  imports: [UiButton],
  templateUrl: './arrow-matches.html',
  styleUrl: './arrow-matches.scss',
})
export class ArrowMatches {
  private readonly resultadosService = inject(ResultadosService);

  protected readonly matches = signal<PartidosArrowResumen | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  constructor() {
    afterNextRender(() => this.load());
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.resultadosService.getPartidosArrow().subscribe({
      next: (matches) => {
        this.matches.set(matches);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  protected outcome(match: PartidoArrow): 'win' | 'draw' | 'loss' | 'pending' {
    const result = match.resultado?.match(/^(\d{1,3})-(\d{1,3})$/);
    if (!result) return 'pending';

    const arrowIsHome = this.isArrowTeam(match.local);
    const arrowIsAway = this.isArrowTeam(match.visitante);
    if (!arrowIsHome && !arrowIsAway) return 'pending';
    const arrowGoals = Number(result[arrowIsHome ? 1 : 2]);
    const opponentGoals = Number(result[arrowIsHome ? 2 : 1]);
    if (arrowGoals > opponentGoals) return 'win';
    if (arrowGoals < opponentGoals) return 'loss';
    return 'draw';
  }

  protected isArrowTeam(teamName: string): boolean {
    return teamName.trim().toLocaleLowerCase().includes('arrow');
  }

  protected formatDate(value: string): string {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
}
