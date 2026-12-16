import { ResumeDto } from '../../core/models/user-profile.model';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService, ThemeMode } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="page active" id="page-profile">
      <div class="page-head">
        <div>
          <h1>Profile</h1>
          <p class="sub">Your name and the links to your job portal profiles.</p>
        </div>
      </div>

      <!-- Appearance -->
      <div class="card panel profile-card">
        <h3 class="section-title">Appearance</h3>
        <div class="set-row" style="border-top:0;padding-top:0">
          <div><b>Theme</b><small>Applies to every screen on this device.</small></div>
          <div class="seg" role="group" aria-label="Theme">
            <button [class.active]="currentTheme === 'light'" (click)="setTheme('light')">
              <svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
              Light
            </button>
            <button [class.active]="currentTheme === 'relaxed'" (click)="setTheme('relaxed')">
              <svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8C8 10 5.9 16.17 3.82 19.83C6.09 22.6 9.47 24 13 24 19.01 24 24 19.01 24 13 24 10.3 22.93 7.85 21.17 6.08"/><path d="M17 8c-1.5-3-4.5-5-8-5C4.48 3 1 6.48 1 11c0 2.76 1.33 5.21 3.39 6.75"/></svg>
              Relaxed
            </button>
            <button [class.active]="currentTheme === 'dark'" (click)="setTheme('dark')">
              <svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
              Dark
            </button>
            <button [class.active]="currentTheme === 'system'" (click)="setTheme('system')">System</button>
          </div>
        </div>
      </div>

      <!-- Name -->
      <div class="card panel profile-card mt">
        <h3 class="section-title">Name</h3>
        <div class="field">
          <label for="pName">Display name</label>
          <input id="pName" [(ngModel)]="displayName" placeholder="Your name" autocomplete="name">
        </div>
      </div>

      <!-- Resume -->
      <div class="card panel profile-card mt">
        <h3 class="section-title">Resume</h3>
        <p class="muted" style="font-size:.875rem;margin-bottom:.75rem" id="resumeMeta">
          {{ resumeUpdatedAt ? ('Last saved ' + (resumeUpdatedAt | date:'mediumDate')) : 'No resume saved yet.' }}
        </p>
        <textarea id="profResume" rows="8" [(ngModel)]="resumeText" placeholder="Paste your resume text here, or upload a .txt or .md file."></textarea>
        
        <div *ngIf="isScanning" class="scan-card" id="resumeScan">
          <div class="scan-beam"></div>
          <div class="scan-title">Extracting resume text...</div>
          <div class="scan-lines"><span></span><span></span><span></span></div>
        </div>

        <div class="resume-actions" style="display:flex;gap:.6rem;margin-top:.75rem;align-items:center;">
          <button class="btn" (click)="resumeFileInput.click()">
            <svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 15V3m0 0-4 4m4-4 4 4M5 21h14"/>
            </svg>
            Upload PDF, .txt or .md
          </button>
          <input #resumeFileInput type="file" (change)="onFileSelected($event)" accept=".pdf,.docx,.txt,.md,application/pdf,text/plain" class="hidden">
          <button class="btn btn-primary" (click)="saveResume()" [disabled]="isSavingResume">
            {{ isSavingResume ? 'Saving...' : 'Save resume' }}
          </button>
        </div>
        <p class="muted" style="font-size:.8125rem;margin-top:.6rem">PDFs, Word docs and text files up to 10MB are parsed automatically.</p>
      </div>

      <!-- Job portal profiles -->
      <div class="card panel profile-card mt">
        <h3 class="section-title">Job portal profiles</h3>
        <p class="muted" style="font-size:.875rem;margin-bottom:1rem">Paste your profile link for each site. Open them from here whenever you need.</p>
        <div id="portalList">
          <div *ngFor="let p of portals" class="portal-row">
            <label [for]="'portal-' + p.id">{{ p.label }}</label>
            <div class="portal-input">
              <input [id]="'portal-' + p.id" [(ngModel)]="portalLinks[p.id]" type="url" placeholder="https://..." autocomplete="off">
              <button class="btn" [disabled]="!portalLinks[p.id]" (click)="openPortal(portalLinks[p.id])" title="Open link">
                <svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:.5rem">
          <button class="btn btn-primary" (click)="saveProfile()" [disabled]="isSavingProfile">
            {{ isSavingProfile ? 'Saving...' : 'Save profile' }}
          </button>
        </div>
      </div>

      <!-- More -->
      <div class="card panel profile-card mt">
        <h3 class="section-title">More</h3>
        <div class="set-row">
          <div><b>Settings</b><small>Theme, text size, density and data.</small></div>
          <button class="btn" routerLink="/settings">Open settings</button>
        </div>
        <div class="set-row">
          <div><b>Sign out</b><small id="profEmail">{{ userEmail }}</small></div>
          <button class="btn btn-danger" (click)="signOut()">Sign out</button>
        </div>
      </div>
    </section>
  `
})
export class ProfileComponent implements OnInit {
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private toastService = inject(ToastService);
  private router = inject(Router);

  currentTheme: ThemeMode = 'light';
  displayName = '';
  userEmail = '';
  resumeText = '';
  resumeUpdatedAt?: string;

  isScanning = false;
  isSavingResume = false;
  isSavingProfile = false;

  portalLinks: Record<string, string> = {};
  readonly portals = [
    { id: 'linkedin', label: 'LinkedIn' },
    { id: 'naukri', label: 'Naukri' },
    { id: 'indeed', label: 'Indeed' },
    { id: 'monster', label: 'Monster' },
    { id: 'glassdoor', label: 'Glassdoor' },
    { id: 'foundit', label: 'Foundit' },
    { id: 'wellfound', label: 'Wellfound' },
    { id: 'other', label: 'Other' }
  ];

  ngOnInit(): void {
    this.currentTheme = this.themeService.currentTheme;
    this.loadProfile();
  }

  private loadProfile(): void {
    this.authService.getMe().subscribe({
      next: (me) => {
        this.displayName = me.name || '';
        this.userEmail = me.email || me.mobile || '';
        this.resumeText = me.resume?.text || '';
        this.resumeUpdatedAt = me.resume?.updatedAt;
        this.portalLinks = me.portalLinks || {};
      }
    });
  }

  setTheme(theme: ThemeMode): void {
    this.themeService.setTheme(theme);
    this.currentTheme = theme;
  }

  saveResume(): void {
    this.isSavingResume = true;
    this.authService.saveResume(this.resumeText).subscribe({
      next: (res: ResumeDto) => {
        this.isSavingResume = false;
        this.resumeUpdatedAt = res.updatedAt;
        this.toastService.show('Resume saved');
      },
      error: () => {
        this.isSavingResume = false;
        this.toastService.show('Failed to save resume');
      }
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file) return;
    this.isScanning = true;
    this.authService.uploadResumeFile(file).subscribe({
      next: (res) => {
        this.isScanning = false;
        this.resumeText = res.text;
        this.resumeUpdatedAt = res.updatedAt;
        this.toastService.show('Resume parsed and saved');
      },
      error: (err: any) => {
        this.isScanning = false;
        const msg = err?.error?.detail || err?.error?.message || 'Failed to parse resume file';
        this.toastService.show(msg);
      }
    });
  }

  saveProfile(): void {
    this.isSavingProfile = true;
    this.authService.updateMe({
      name: this.displayName,
      portalLinks: this.portalLinks
    }).subscribe({
      next: () => {
        this.isSavingProfile = false;
        this.toastService.show('Profile updated');
      },
      error: () => {
        this.isSavingProfile = false;
        this.toastService.show('Failed to update profile');
      }
    });
  }

  openPortal(url?: string): void {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  signOut(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.show('Signed out');
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.router.navigate(['/auth/login']);
      }
    });
  }
}
