import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ThemeMode = 'light' | 'relaxed' | 'dark' | 'system';
export type DensityMode = 'comfortable' | 'compact';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private themeSubject = new BehaviorSubject<ThemeMode>('light');
  public theme$ = this.themeSubject.asObservable();

  private textSizeSubject = new BehaviorSubject<number>(16);
  public textSize$ = this.textSizeSubject.asObservable();

  private densitySubject = new BehaviorSubject<DensityMode>('comfortable');
  public density$ = this.densitySubject.asObservable();

  constructor() {
    const savedTheme = (localStorage.getItem('trackify-theme') as ThemeMode) || 'light';
    const savedSize = parseInt(localStorage.getItem('trackify-text-size') || '16', 10);
    const savedDensity = (localStorage.getItem('trackify-density') as DensityMode) || 'comfortable';

    this.setTheme(savedTheme, false);
    this.setTextSize(savedSize, false);
    this.setDensity(savedDensity, false);

    // Watch system dark mode change if in system theme
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (this.themeSubject.value === 'system') {
          this.applyThemeToDom('system');
        }
      });
    }
  }

  get currentTheme(): ThemeMode {
    return this.themeSubject.value;
  }

  get currentTextSize(): number {
    return this.textSizeSubject.value;
  }

  get currentDensity(): DensityMode {
    return this.densitySubject.value;
  }

  setTheme(theme: ThemeMode, persist = true): void {
    this.themeSubject.next(theme);
    this.applyThemeToDom(theme);
    if (persist) {
      localStorage.setItem('trackify-theme', theme);
    }
  }

  setTextSize(size: number, persist = true): void {
    const validSize = Math.max(14, Math.min(18, size));
    this.textSizeSubject.next(validSize);
    document.body.classList.remove('fs-14', 'fs-15', 'fs-16', 'fs-17', 'fs-18');
    document.body.classList.add(`fs-${validSize}`);
    if (persist) {
      localStorage.setItem('trackify-text-size', validSize.toString());
    }
  }

  setDensity(density: DensityMode, persist = true): void {
    this.densitySubject.next(density);
    if (density === 'compact') {
      document.body.classList.add('compact');
    } else {
      document.body.classList.remove('compact');
    }
    if (persist) {
      localStorage.setItem('trackify-density', density);
    }
  }

  cycleTheme(): void {
    const themes: ThemeMode[] = ['light', 'relaxed', 'dark'];
    const nextIdx = (themes.indexOf(this.themeSubject.value) + 1) % themes.length;
    this.setTheme(themes[nextIdx]);
  }

  private applyThemeToDom(theme: ThemeMode): void {
    let resolvedTheme: 'light' | 'relaxed' | 'dark' = 'light';
    if (theme === 'system') {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      resolvedTheme = prefersDark ? 'dark' : 'light';
    } else {
      resolvedTheme = theme;
    }
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }
}
