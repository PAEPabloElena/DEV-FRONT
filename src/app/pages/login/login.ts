import { isPlatformBrowser } from '@angular/common';
import { Component, inject, OnDestroy, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { UiButton, UiInput, UiToastService } from '../../shared/components';

interface PitchPoint {
  x: number;
  y: number;
}

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, UiInput, UiButton],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit, OnDestroy {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(UiToastService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private animationTimer: ReturnType<typeof setTimeout> | undefined;
  private successTimer: ReturnType<typeof setTimeout> | undefined;
  protected readonly notice = signal('');
  protected readonly loading = signal(false);
  protected readonly loginSuccess = signal(false);
  protected readonly ballPosition = signal({ x: 50, y: 50 });
  protected readonly ballMoving = signal(false);
  protected readonly goalScored = signal(false);
  protected readonly goalAnnouncement = signal('');
  protected readonly loginForm = this.formBuilder.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  private readonly playerPoints: PitchPoint[] = [
    { x: 32.08, y: 29.67 },
    { x: 40.21, y: 68.33 },
    { x: 57.71, y: 30 },
    { x: 67.92, y: 68.33 },
  ];

  ngOnInit(): void {
    if (!this.isBrowser) return;
    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReducedMotion) return;
    this.scheduleNextShot(1200);
  }

  ngOnDestroy(): void {
    if (this.animationTimer) clearTimeout(this.animationTimer);
    if (this.successTimer) clearTimeout(this.successTimer);
  }

  private scheduleNextShot(delay: number): void {
    this.animationTimer = setTimeout(() => this.prepareShot(), delay);
  }

  private prepareShot(): void {
    this.goalScored.set(false);
    this.goalAnnouncement.set('');
    this.ballMoving.set(false);
    this.ballPosition.set({ x: 50, y: 50 });
    const route = this.shufflePlayers();
    const goal = {
      x: Math.random() < 0.5 ? 0.6 : 99.4,
      y: 44 + Math.random() * 12,
    };

    this.animationTimer = setTimeout(() => {
      this.ballMoving.set(true);
      this.animatePasses(route, 0, goal);
    }, 80);
  }

  private animatePasses(route: PitchPoint[], index: number, goal: PitchPoint): void {
    const point = route[index];
    const reachedGoal = point === undefined;
    this.ballPosition.set(point ?? goal);
    this.animationTimer = setTimeout(() => {
      if (reachedGoal) {
        this.showGoal();
      } else {
        this.animatePasses(route, index + 1, goal);
      }
    }, 620);
  }

  private shufflePlayers(): PitchPoint[] {
    const points = this.playerPoints.map((point) => ({ ...point }));
    for (let index = points.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [points[index], points[swapIndex]] = [points[swapIndex], points[index]];
    }
    return points;
  }

  private showGoal(): void {
    this.ballMoving.set(false);
    this.goalScored.set(true);
    this.goalAnnouncement.set('¡Gol!');

    this.animationTimer = setTimeout(() => {
      this.goalScored.set(false);
      this.goalAnnouncement.set('');
      this.scheduleNextShot(900 + Math.random() * 1300);
    }, 1700);
  }

  protected submit(): void {
    if (this.loading() || this.loginSuccess()) return;
    this.notice.set('');
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.auth.signIn(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        const reducedMotion =
          this.isBrowser &&
          (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
        if (!this.isBrowser || reducedMotion) {
          void this.router.navigate(['/index']);
          return;
        }
        if (this.animationTimer) {
          clearTimeout(this.animationTimer);
          this.animationTimer = undefined;
        }
        this.ballMoving.set(false);
        this.goalScored.set(false);
        this.goalAnnouncement.set('');
        this.loginSuccess.set(true);
        this.successTimer = setTimeout(() => {
          void this.router.navigate(['/index']);
        }, 280);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.toast.error(this.errorMessage(err), { title: 'No se pudo iniciar sesión' });
      },
    });
  }
  private errorMessage(err: unknown): string {
    if (!(err instanceof HttpErrorResponse)) return 'La API no devolvió un token de sesión válido.';
    if (err.status === 0) return 'No se pudo conectar con el servidor.';
    if (err.status === 400 || err.status === 401 || err.status === 403)
      return 'Usuario o contraseña incorrectos.';
    return 'Se produjo un error inesperado. Inténtalo de nuevo.';
  }
}
