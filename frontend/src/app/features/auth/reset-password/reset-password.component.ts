import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AuthStateService } from '../../../core/services/auth-state.service';

interface FormErrors {
  newPassword?: string;
  confirmNewPassword?: string;
}

/** RFC 7807 body the backend returns for errors (see backend ProblemDetailConfig). */
interface ProblemBody {
  type?: string;
  detail?: string;
  errors?: Record<string, string>;
}

const INVALID_LINK_MESSAGE = 'This reset link is invalid, has expired, or has already been used. Please request a new one.';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main id="login" class="login">
      <section class="login-brand">
        <div class="brand">
          <span class="logo">
            <svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
            </svg>
          </span>
          <span>Trackify</span>
        </div>
        <h2>Calm, clear tracking for every application.</h2>
        <p>Track jobs from LinkedIn, Naukri, Indeed and referrals in one place. Move each one through your pipeline and never miss a follow-up.</p>
      </section>

      <section class="login-form">
        <div class="login-card">
          <h1>Reset password</h1>
          <p class="sub">Choose a new password for your Trackify account.</p>

          <!-- Missing token notice -->
          <div *ngIf="isMissingToken" class="card panel err" style="margin-bottom:1.25rem;border-color:var(--rejected);">
            <p style="margin:0 0 0.75rem 0;color:var(--text);font-size:0.9rem;">
              No reset token found. Please click the reset link sent to your email or request a new one.
            </p>
            <button class="btn btn-primary" routerLink="/auth/forgot-password">Request new link</button>
          </div>

          <!-- Reset Password Form -->
          <ng-container *ngIf="!isMissingToken && !isSuccess">
            <!-- New Password -->
            <div class="field">
              <label for="newPass">New password</label>
              <div class="pw">
                <input id="newPass"
                       [(ngModel)]="newPassword"
                       [type]="showPassword ? 'text' : 'password'"
                       autocomplete="new-password"
                       placeholder="8+ characters, 1 uppercase letter, 1 number"
                       (keydown.enter)="submitReset()">
                <button type="button" class="icon-btn pw-toggle" (click)="showPassword = !showPassword" aria-label="Show password">
                  <svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path *ngIf="!showPassword" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle *ngIf="!showPassword" cx="12" cy="12" r="3"/>
                    <path *ngIf="showPassword" d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A10.9 10.9 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/>
                  </svg>
                </button>
              </div>
              <span class="err">{{ errors.newPassword }}</span>
            </div>

            <!-- Confirm New Password -->
            <div class="field">
              <label for="confirmPass">Confirm new password</label>
              <div class="pw">
                <input id="confirmPass"
                       [(ngModel)]="confirmNewPassword"
                       [type]="showConfirmPassword ? 'text' : 'password'"
                       autocomplete="new-password"
                       placeholder="Retype new password"
                       (keydown.enter)="submitReset()">
                <button type="button" class="icon-btn pw-toggle" (click)="showConfirmPassword = !showConfirmPassword" aria-label="Show password">
                  <svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path *ngIf="!showConfirmPassword" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle *ngIf="!showConfirmPassword" cx="12" cy="12" r="3"/>
                    <path *ngIf="showConfirmPassword" d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A10.9 10.9 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/>
                  </svg>
                </button>
              </div>
              <span class="err">{{ errors.confirmNewPassword }}</span>
            </div>

            <div class="auth-msg" *ngIf="generalError">{{ generalError }}</div>
            <button *ngIf="isInvalidToken" class="btn block" style="margin-bottom:0.75rem;" routerLink="/auth/forgot-password">
              Request a new link
            </button>

            <button class="btn btn-primary block" (click)="submitReset()" [disabled]="isLoading">
              {{ isLoading ? 'Resetting password...' : 'Reset password' }}
            </button>
          </ng-container>

          <!-- Success State -->
          <div *ngIf="isSuccess" class="card panel" style="background:var(--accent-soft);border-color:var(--accent);margin-bottom:1rem;">
            <p style="margin:0 0 0.5rem 0;font-weight:600;color:var(--accent);">Password reset successful!</p>
            <p style="margin:0;font-size:0.875rem;color:var(--text);">
              Your password has been updated. You can now log in with your new credentials.
            </p>
            <button class="btn btn-primary block" style="margin-top:1.25rem;" routerLink="/auth/login">
              Log in now
            </button>
          </div>

          <div class="auth-links" style="margin-top:1.25rem;">
            <button class="link" routerLink="/auth/login">Back to Log in</button>
          </div>
        </div>
      </section>
    </main>
  `
})
export class ResetPasswordComponent implements OnInit {
  private authService = inject(AuthService);
  private authState = inject(AuthStateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  token: string | null = null;
  isMissingToken = false;
  isInvalidToken = false;
  isLoading = false;
  isSuccess = false;
  generalError = '';

  newPassword = '';
  confirmNewPassword = '';
  showPassword = false;
  showConfirmPassword = false;

  errors: FormErrors = {};

  ngOnInit() {
    this.authState.setUnauthenticated();
    this.token = this.route.snapshot.queryParamMap.get('token');

    // Keep token in component memory, clean query params from address bar
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true,
      preserveFragment: false
    });

    if (!this.token) {
      this.isMissingToken = true;
    }
  }

  submitReset(): void {
    this.errors = {};
    this.generalError = '';
    this.isInvalidToken = false;

    if (!this.token) {
      this.isMissingToken = true;
      return;
    }

    // Mirrors the backend rule (PasswordResetDto / api-spec.md): 8-72 chars, an uppercase letter and a digit.
    if (!this.newPassword) {
      this.errors.newPassword = 'New password is required';
      return;
    }

    if (this.newPassword.length < 8 || this.newPassword.length > 72) {
      this.errors.newPassword = 'Password must be 8 to 72 characters';
      return;
    }

    if (!/[A-Z]/.test(this.newPassword) || !/\d/.test(this.newPassword)) {
      this.errors.newPassword = 'Password must contain at least one uppercase letter and one number';
      return;
    }

    if (this.newPassword !== this.confirmNewPassword) {
      this.errors.confirmNewPassword = 'Passwords do not match';
      return;
    }

    this.isLoading = true;

    this.authService.resetPassword(this.token, this.newPassword).subscribe({
      next: () => {
        this.isLoading = false;
        this.isSuccess = true;
        this.authState.setUnauthenticated();
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading = false;
        this.showResetError(err);
      }
    });
  }

  private showResetError(err: HttpErrorResponse): void {
    const problem: ProblemBody = (err.error && typeof err.error === 'object') ? err.error : {};
    const passwordError = problem.errors?.['newPassword'];

    if (err.status === 400 && passwordError) {
      // Backend password-policy message, e.g. "must contain at least one uppercase letter"
      this.errors.newPassword = 'Password ' + passwordError;
    } else if (err.status === 400 && problem.type?.endsWith('/invalid-token')) {
      this.isInvalidToken = true;
      this.generalError = INVALID_LINK_MESSAGE;
    } else if (err.status === 0) {
      this.generalError = 'Cannot reach the server. Check your connection and try again.';
    } else {
      // Anything else (404/5xx) is not the user's fault and its detail is developer-facing;
      // the backend logs it with a correlation id.
      this.generalError = 'Something went wrong while resetting your password. Please try again.';
    }
  }
}
