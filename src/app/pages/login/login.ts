import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth.service';
import { UiButton, UiInput, UiToastService } from '../../shared/components';

@Component({ selector: 'app-login', imports: [ReactiveFormsModule, RouterLink, UiInput, UiButton], templateUrl: './login.html', styleUrl: './login.scss' })
export class Login {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(UiToastService);
  protected readonly notice = signal('');
  protected readonly loading = signal(false);
  protected readonly loginForm = this.formBuilder.nonNullable.group({
    username: ['', Validators.required], password: ['', Validators.required],
  });
  protected submit(): void {
    this.notice.set('');
    if (this.loginForm.invalid) { this.loginForm.markAllAsTouched(); return; }
    this.loading.set(true);
    this.auth.signIn(this.loginForm.getRawValue()).subscribe({
      next: () => { this.loading.set(false); this.router.navigate(['/index']); },
      error: (err: unknown) => {
        this.loading.set(false);
        this.toast.error(this.errorMessage(err), { title: 'No se pudo iniciar sesión' });
      },
    });
  }
  private errorMessage(err: unknown): string {
    if (!(err instanceof HttpErrorResponse)) return 'La API no devolvió un token de sesión válido.';
    if (err.status === 0) return 'No se pudo conectar con el servidor.';
    if (err.status === 400 || err.status === 401 || err.status === 403) return 'Usuario o contraseña incorrectos.';
    return 'Se produjo un error inesperado. Inténtalo de nuevo.';
  }
}
