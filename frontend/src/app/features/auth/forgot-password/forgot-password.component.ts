import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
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
          <h1>Forgot password</h1>
          <p class="sub">Enter your email or mobile number to receive a reset link.</p>

          <ng-container *ngIf="!isSuccess">
            <div class="field">
              <label for="fEmail">Email or Mobile Number</label>
              <input id="fEmail"
                     [(ngModel)]="identifier"
                     type="text"
                     autocomplete="username"
                     placeholder="you@example.com or +1234567890"
                     (keydown.enter)="onSubmit()">
              <span class="err">{{ emailError }}</span>
            </div>

            <div class="auth-msg" *ngIf="errorMessage">{{ errorMessage }}</div>

            <button class="btn btn-primary block" (click)="onSubmit()" [disabled]="isLoading">
              {{ isLoading ? 'Sending...' : 'Send reset link' }}
            </button>
          </ng-container>

          <div *ngIf="isSuccess" class="card panel" style="background:var(--accent-soft);border-color:var(--accent);margin-bottom:1rem;">
            <p style="margin:0 0 0.5rem 0;font-weight:600;color:var(--accent);">Check your inbox</p>
            <p style="margin:0;font-size:0.875rem;color:var(--text);">
              If an account with that email exists, a password reset link has been sent. Check Mailpit at port 8025 if running locally.
            </p>
          </div>

          <div class="auth-links" style="margin-top:1.25rem;">
            <button class="link" routerLink="/auth/login">Back to Log in</button>
          </div>
        </div>
      </section>
    </main>
  `
})
export class ForgotPasswordComponent {
  private authService = inject(AuthService);

  identifier = '';
  emailError = '';
  errorMessage = '';
  isLoading = false;
  isSuccess = false;

  onSubmit(): void {
    this.emailError = '';
    this.errorMessage = '';

    const id = this.identifier.trim();
    if (!id) {
      this.emailError = 'Please enter your email or mobile number';
      return;
    }

    this.isLoading = true;

    this.authService.requestPasswordReset(id).subscribe({
      next: () => {
        this.isLoading = false;
        this.isSuccess = true;
      },
      error: (err) => {
        this.isLoading = false;
        if (err.status === 429) {
          this.errorMessage = 'Too many requests. Please try again later.';
        } else if (err.status >= 500) {
          this.errorMessage = 'Service temporarily unavailable. Please try again later.';
        } else {
          // Anti-enumeration: treat as success
          this.isSuccess = true;
        }
      }
    });
  }
}
