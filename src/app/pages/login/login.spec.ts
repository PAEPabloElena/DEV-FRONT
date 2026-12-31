import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { UiToastService } from '../../shared/components';
import { Login } from './login';

describe('Login', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { signIn: () => of({}) } },
        { provide: UiToastService, useValue: { error: vi.fn() } },
      ],
    });
  });

  it('animates a successful login before navigating to the dashboard', async () => {
    const fixture = TestBed.createComponent(Login);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const inputs = root.querySelectorAll<HTMLInputElement>('form input');
    inputs[0].value = 'pablo';
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[1].value = 'secret';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const form = root.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(root.querySelector('.card')?.classList.contains('login-success')).toBe(true);
    expect(navigate).not.toHaveBeenCalled();

    await new Promise((resolve) => setTimeout(resolve, 280));

    expect(navigate).toHaveBeenCalledWith(['/index']);
    fixture.destroy();
  });
});
