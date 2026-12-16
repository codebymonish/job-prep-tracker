import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService, ThemeMode, DensityMode } from '../../core/services/theme.service';
import { ApplicationService } from '../../core/services/application.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page active" id="page-settings">
      <div class="page-head">
        <div>
          <h1>Settings</h1>
          <p class="sub">Appearance, data and account</p>
        </div>
      </div>

      <div class="settings">
        <!-- Appearance -->
        <div class="card panel">
          <h3 class="section-title">Appearance</h3>
          <div class="set-row">
            <div><b>Theme</b><small>Light for daytime, Relaxed for long sessions, Dark for night.</small></div>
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
          <div class="set-row">
            <div><b>Text size</b><small>Scales the whole interface.</small></div>
            <div class="fs-ctrl">
              <button class="btn" (click)="changeTextSize(-1)" aria-label="Smaller text">A−</button>
              <span id="fsLabel" class="muted">{{ currentTextSize }}px</span>
              <button class="btn" (click)="changeTextSize(1)" aria-label="Larger text">A+</button>
            </div>
          </div>
          <div class="set-row">
            <div><b>Density</b><small>Compact fits more applications on screen.</small></div>
            <div class="seg" role="group" aria-label="Density">
              <button [class.active]="currentDensity === 'comfortable'" (click)="setDensity('comfortable')">Comfortable</button>
              <button [class.active]="currentDensity === 'compact'" (click)="setDensity('compact')">Compact</button>
            </div>
          </div>
        </div>

        <!-- Data -->
        <div class="card panel">
          <h3 class="section-title">Data</h3>
          <div class="set-row">
            <div><b>Export applications</b><small>Download everything as a CSV file.</small></div>
            <button class="btn" (click)="exportCSV()">
              <svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/>
              </svg>
              Export CSV
            </button>
          </div>
          <div class="set-row">
            <div><b>Import from CSV</b><small>Columns: company, role, status, source, location, salary, applied (YYYY-MM-DD).</small></div>
            <button class="btn" (click)="importFileInput.click()">
              <svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 15V3m0 0-4 4m4-4 4 4M5 21h14"/>
              </svg>
              Import CSV
            </button>
            <input #importFileInput type="file" (change)="onImportSelected($event)" accept=".csv,text/csv" class="hidden">
          </div>
        </div>

        <!-- Security -->
        <div class="card panel">
          <h3 class="section-title">Security</h3>
          <div class="set-row">
            <div><b>Change password</b><small>Use at least 8 characters, with a letter and a number.</small></div>
            <button class="btn" (click)="showPasswordModal = true">Change password</button>
          </div>
        </div>

        <!-- Danger card -->
        <div class="card panel danger-card">
          <div class="set-row">
            <div><b>Delete account</b><small>Permanently remove your applications, resume and profile.</small></div>
            <button class="btn btn-danger" (click)="showDeleteModal = true">Delete account</button>
          </div>
        </div>

        <!-- Account -->
        <div class="card panel">
          <h3 class="section-title">Account</h3>
          <div class="set-row">
            <div><b>Welcome tour</b><small>Walk through the main screens again.</small></div>
            <button class="btn" (click)="showTour()">Show tour</button>
          </div>
          <div class="set-row">
            <div><b id="accountEmail">{{ userEmail }}</b><small>Signed in</small></div>
            <button class="btn" (click)="signOut()">Sign out</button>
          </div>
        </div>
      </div>

      <!-- Password Change Dialog -->
      <div *ngIf="showPasswordModal" class="backdrop open" (click)="showPasswordModal = false"></div>
      <div *ngIf="showPasswordModal" class="sheet open" role="dialog" aria-modal="true" style="padding:1.5rem;max-width:440px;">
        <header class="sheet-head" style="border:0;padding:0 0 1rem;">
          <h3 class="sheet-title">Change Password</h3>
          <button class="icon-btn" (click)="showPasswordModal = false">✕</button>
        </header>
        <div class="field">
          <label>Current Password</label>
          <input type="password" [(ngModel)]="currentPassword">
        </div>
        <div class="field">
          <label>New Password</label>
          <input type="password" [(ngModel)]="newPassword" placeholder="At least 8 chars, 1 letter, 1 number">
        </div>
        <div class="field">
          <label>Confirm New Password</label>
          <input type="password" [(ngModel)]="confirmNewPassword">
        </div>
        <div class="err" *ngIf="passwordError">{{ passwordError }}</div>
        <div class="sheet-foot" style="border:0;padding:1rem 0 0;">
          <button class="btn" (click)="showPasswordModal = false">Cancel</button>
          <button class="btn btn-primary" (click)="submitPasswordChange()" [disabled]="isSubmittingPassword">
            {{ isSubmittingPassword ? 'Saving...' : 'Update Password' }}
          </button>
        </div>
      </div>

      <!-- Delete Account Dialog -->
      <div *ngIf="showDeleteModal" class="backdrop open" (click)="showDeleteModal = false"></div>
      <div *ngIf="showDeleteModal" class="sheet open" role="dialog" aria-modal="true" style="padding:1.5rem;max-width:440px;">
        <header class="sheet-head" style="border:0;padding:0 0 1rem;">
          <h3 class="sheet-title" style="color:var(--rejected);">Delete Account</h3>
          <button class="icon-btn" (click)="showDeleteModal = false">✕</button>
        </header>
        <p style="font-size:0.875rem;color:var(--text-2);margin-bottom:1rem;">
          This will permanently delete your account, applications, notes and parsed resume. Type <strong>DELETE</strong> below to confirm.
        </p>
        <div class="field">
          <input [(ngModel)]="deleteConfirmText" placeholder="DELETE">
        </div>
        <div class="err" *ngIf="deleteError">{{ deleteError }}</div>
        <div class="sheet-foot" style="border:0;padding:1rem 0 0;">
          <button class="btn" (click)="showDeleteModal = false">Cancel</button>
          <button class="btn btn-danger" [disabled]="deleteConfirmText !== 'DELETE' || isDeletingAccount" (click)="confirmDeleteAccount()">
            {{ isDeletingAccount ? 'Deleting...' : 'Permanently Delete' }}
          </button>
        </div>
      </div>
    </section>
  `
})
export class SettingsComponent implements OnInit {
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private applicationService = inject(ApplicationService);
  private toastService = inject(ToastService);
  private router = inject(Router);

  currentTheme: ThemeMode = 'light';
  currentTextSize = 16;
  currentDensity: DensityMode = 'comfortable';
  userEmail = '';

  showPasswordModal = false;
  currentPassword = '';
  newPassword = '';
  confirmNewPassword = '';
  passwordError = '';
  isSubmittingPassword = false;

  showDeleteModal = false;
  deleteConfirmText = '';
  deleteError = '';
  isDeletingAccount = false;

  ngOnInit(): void {
    this.currentTheme = this.themeService.currentTheme;
    this.currentTextSize = this.themeService.currentTextSize;
    this.currentDensity = this.themeService.currentDensity;
    this.authService.getMe().subscribe({
      next: (me) => {
        this.userEmail = me.email || me.mobile || '';
      }
    });
  }

  setTheme(theme: ThemeMode): void {
    this.themeService.setTheme(theme);
    this.currentTheme = theme;
  }

  changeTextSize(delta: number): void {
    const newSize = Math.max(14, Math.min(18, this.currentTextSize + delta));
    this.themeService.setTextSize(newSize);
    this.currentTextSize = newSize;
  }

  setDensity(density: DensityMode): void {
    this.themeService.setDensity(density);
    this.currentDensity = density;
  }

  exportCSV(): void {
    this.applicationService.exportCsv().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `trackify-applications-${new Date().toISOString().substring(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.toastService.show('Applications exported to CSV');
      },
      error: () => {
        this.toastService.show('Failed to export CSV');
      }
    });
  }

  onImportSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file) return;
    this.applicationService.importCsv(file).subscribe({
      next: (res) => {
        this.toastService.show(`Imported ${res.imported} applications`);
        window.dispatchEvent(new CustomEvent('trackify:application-updated'));
      },
      error: (err) => {
        this.toastService.show(err.error?.message || 'Failed to import CSV');
      }
    });
  }

  showTour(): void {
    window.dispatchEvent(new CustomEvent('trackify:start-tour'));
  }

  submitPasswordChange(): void {
    this.passwordError = '';
    if (!this.currentPassword) {
      this.passwordError = 'Enter your current password';
      return;
    }
    if (!this.newPassword || this.newPassword.length < 8) {
      this.passwordError = 'New password must be at least 8 characters';
      return;
    }
    if (this.newPassword !== this.confirmNewPassword) {
      this.passwordError = 'Passwords do not match';
      return;
    }

    this.isSubmittingPassword = true;
    this.authService.changePassword({
      currentPassword: this.currentPassword,
      newPassword: this.newPassword,
      confirmNewPassword: this.confirmNewPassword
    }).subscribe({
      next: () => {
        this.isSubmittingPassword = false;
        this.showPasswordModal = false;
        this.toastService.show('Password changed successfully');
      },
      error: (err) => {
        this.isSubmittingPassword = false;
        this.passwordError = err.error?.message || 'Failed to change password';
      }
    });
  }

  confirmDeleteAccount(): void {
    if (this.deleteConfirmText !== 'DELETE') return;
    this.isDeletingAccount = true;
    this.deleteError = '';
    this.authService.deleteAccount({ confirmation: 'DELETE' }).subscribe({
      next: () => {
        this.isDeletingAccount = false;
        this.showDeleteModal = false;
        this.toastService.show('Account deleted');
        this.router.navigate(['/auth/login']);
      },
      error: (err) => {
        this.isDeletingAccount = false;
        this.deleteError = err.error?.message || 'Failed to delete account';
      }
    });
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
