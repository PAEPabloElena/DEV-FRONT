import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({ selector: 'app-login', imports: [ReactiveFormsModule], templateUrl: './login.html', styleUrl: './login.scss' })
export class Login {
  private readonly formBuilder = inject(FormBuilder);
  protected readonly notice = signal('');
  protected readonly loginForm = this.formBuilder.nonNullable.group({
    username: ['', Validators.required], password: ['', Validators.required],
  });
  protected submit(): void {
    this.notice.set('');
    if (this.loginForm.invalid) { this.loginForm.markAllAsTouched(); return; }
    this.notice.set('El acceso aún no está conectado al servicio de autenticación.');
  }
}
