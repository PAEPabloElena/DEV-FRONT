import { Component, afterNextRender, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { MenuItem, MenuService } from '../../services/menu.service';
import { UiButton, UiToastService } from '../../shared/components';
import { ArrowMatches } from './arrow-matches';

@Component({
  selector: 'app-index',
  imports: [RouterLink, RouterOutlet, UiButton, ArrowMatches],
  templateUrl: './index.html',
  styleUrl: './index.scss',
})
export class Index {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(UiToastService);
  private readonly menuService = inject(MenuService);

  protected readonly menu = signal<MenuItem[]>([]);
  protected readonly menuLoading = signal(true);
  protected readonly menuError = signal(false);
  protected readonly selected = signal<MenuItem | null>(null);
  protected readonly submenu = signal<MenuItem[]>([]);
  protected readonly hasScreen = signal(false);
  protected readonly sideOpen = signal(true);
  protected readonly submenuLoading = signal(false);
  protected readonly submenuError = signal(false);
  private submenuRequest?: Subscription;

  constructor() {
    afterNextRender(() => this.loadMenu());
  }

  protected loadMenu(): void {
    this.menuLoading.set(true);
    this.menuError.set(false);
    this.menuService.getMenu().subscribe({
      next: (items) => {
        this.menu.set(items);
        const selected = this.selected();
        if (selected && !items.some((item) => String(item.id) === String(selected.id))) {
          this.submenuRequest?.unsubscribe();
          this.submenuRequest = undefined;
          this.selected.set(null);
          this.submenu.set([]);
          this.submenuLoading.set(false);
          this.submenuError.set(false);
        }
        this.menuLoading.set(false);
      },
      error: () => {
        this.menuError.set(true);
        this.menuLoading.set(false);
      },
    });
  }

  protected isHomeItem(item: MenuItem): boolean {
    return item.label.trim().toLocaleLowerCase() === 'inicio';
  }

  protected isMenuItemActive(item: MenuItem): boolean {
    const selected = this.selected();
    return this.isHomeItem(item) ? !selected && !this.hasScreen() : selected?.id === item.id;
  }

  protected select(item: MenuItem): void {
    this.submenuRequest?.unsubscribe();
    this.submenuRequest = undefined;
    if (this.isHomeItem(item)) {
      this.selected.set(null);
      this.submenu.set([]);
      this.submenuLoading.set(false);
      this.submenuError.set(false);
      void this.router.navigate(['/index']);
      return;
    }
    if (this.selected()?.id === item.id) {
      this.selected.set(null);
      this.submenu.set([]);
      return;
    }
    this.selected.set(item);
    this.submenu.set([]);
    this.submenuLoading.set(true);
    this.submenuError.set(false);
    this.submenuRequest = this.menuService.getSubmenu(item.id).subscribe({
      next: (items) => {
        this.submenu.set(items);
        this.submenuLoading.set(false);
      },
      error: () => {
        this.submenuError.set(true);
        this.submenuLoading.set(false);
      },
    });
  }

  protected retrySubmenu(): void {
    const item = this.selected();
    if (!item) return;
    this.selected.set(null);
    this.select(item);
  }

  protected openScreen(item: MenuItem): void {
    if (!item.pantalla) return;
    let screen = item.pantalla.trim();
    if (/^https?:\/\//i.test(screen)) {
      const url = new URL(screen);
      if (url.origin !== window.location.origin) {
        this.toast.error('El destino externo del menú no está autorizado.');
        return;
      }
      screen = url.pathname;
    }
    const path = screen.replace(/^\/+/, '').replace(/^index\/?/i, '');
    if (!path) {
      this.router.navigate(['/index']);
      return;
    }
    const known = this.route.routeConfig?.children?.map((r) => r.path) ?? [];
    const match = known.find((p) => p && p !== '**' && p.toLowerCase() === path.toLowerCase());
    if (!match) {
      this.toast.error(`La pantalla «${item.pantalla}» no está registrada en la aplicación.`);
      return;
    }
    this.router.navigate([match], { relativeTo: this.route });
  }

  protected logout(): void {
    this.auth.signOut();
    this.router.navigate(['/login']);
  }
}
