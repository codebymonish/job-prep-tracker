import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { RegisterRequest } from '../../../core/models/auth.dto';

interface FormErrors {
  name?: string;
  identifier?: string;
  mobile?: string;
  otp?: string;
  password?: string;
  confirmPassword?: string;
}

@Component({
  selector: 'app-login',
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
          <h1 id="authTitle">{{ isSignup ? 'Create an account' : (isOtpMode ? 'Sign in with Mobile OTP' : 'Log in') }}</h1>
          <p class="sub" id="authSub">{{ isSignup ? 'Start tracking your applications in under a minute.' : (isOtpMode ? 'Enter your mobile number to receive a verification code.' : 'Welcome back. Enter your details to continue.') }}</p>

          <!-- Signup Name field -->
          <div class="field" *ngIf="isSignup">
            <label for="lName">Name</label>
            <input id="lName" [(ngModel)]="name" autocomplete="name" placeholder="Your name" (keydown.enter)="submitAuth()">
            <span class="err" id="eName">{{ errors.name }}</span>
          </div>

          <!-- Email or Identifier field -->
          <div class="field" *ngIf="!isOtpMode">
            <label for="lEmail">{{ isSignup ? 'Email' : 'Email or Mobile Number' }}</label>
            <input id="lEmail"
                   [(ngModel)]="emailOrMobile"
                   [type]="isSignup ? 'email' : 'text'"
                   autocomplete="username"
                   [placeholder]="isSignup ? 'you@example.com' : 'you@example.com or +1234567890'"
                   (keydown.enter)="submitAuth()">
            <span class="err" id="eEmail">{{ errors.identifier }}</span>
          </div>

          <!-- Mobile field for OTP mode -->
          <div class="field" *ngIf="isOtpMode">
            <label for="lMobile">Mobile number</label>
            <input id="lMobile" [(ngModel)]="mobile" type="tel" autocomplete="tel" placeholder="+1234567890" (keydown.enter)="otpSent ? submitAuth() : requestOtp()">
            <span class="err" id="eMobile">{{ errors.mobile }}</span>
          </div>

          <!-- OTP Code field -->
          <div class="field" *ngIf="isOtpMode && otpSent">
            <label for="lOtp">6-digit Code</label>
            <input id="lOtp" [(ngModel)]="otpCode" type="text" maxlength="6" placeholder="123456" (keydown.enter)="submitAuth()">
            <span class="err" id="eOtp">{{ errors.otp }}</span>
          </div>

          <!-- Password field -->
          <div class="field" *ngIf="!isOtpMode">
            <label for="lPass">Password</label>
            <div class="pw">
              <input id="lPass"
                     [(ngModel)]="password"
                     [type]="showPassword ? 'text' : 'password'"
                     autocomplete="current-password"
                     placeholder="At least 6 characters"
                     (keydown.enter)="submitAuth()">
              <button type="button" class="icon-btn pw-toggle" (click)="showPassword = !showPassword" aria-label="Show password">
                <svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                  <path *ngIf="!showPassword" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle *ngIf="!showPassword" cx="12" cy="12" r="3"/>
                  <path *ngIf="showPassword" d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A10.9 10.9 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/>
                </svg>
              </button>
            </div>
            <span class="err" id="ePass">{{ errors.password }}</span>
          </div>

          <!-- Confirm Password field -->
          <div class="field" *ngIf="isSignup">
            <label for="lConfirm">Confirm password</label>
            <input id="lConfirm"
                   [(ngModel)]="confirmPassword"
                   [type]="showPassword ? 'text' : 'password'"
                   autocomplete="new-password"
                   placeholder="Repeat password"
                   (keydown.enter)="submitAuth()">
            <span class="err" id="eConfirm">{{ errors.confirmPassword }}</span>
          </div>

          <div class="auth-msg" id="authMsg">{{ generalMessage }}</div>

          <button class="btn btn-primary block" id="authSubmit" (click)="isOtpMode && !otpSent ? requestOtp() : submitAuth()" [disabled]="isLoading">
            {{ isLoading ? 'Please wait...' : (isSignup ? 'Create account' : (isOtpMode && !otpSent ? 'Send OTP code' : (isOtpMode ? 'Verify & Sign in' : 'Log in'))) }}
          </button>

          <div class="auth-links">
            <button class="link" *ngIf="!isSignup && !isOtpMode" routerLink="/auth/forgot-password">Forgot password?</button>
            <button class="link" *ngIf="!isSignup" (click)="toggleOtpMode()">{{ isOtpMode ? 'Sign in with password' : 'Sign in with SMS OTP' }}</button>
            <button class="link" (click)="toggleAuthMode()" id="authSwitch">{{ isSignup ? 'Already have an account? Log in' : 'Create an account' }}</button>
          </div>
        </div>
      </section>
    </main>
  `
})
export class LoginComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isSignup = false;
  isOtpMode = false;
  otpSent = false;
  showPassword = false;
  isLoading = false;

  name = '';
  emailOrMobile = '';
  password = '';
  confirmPassword = '';
  mobile = '';
  otpCode = '';

  errors: FormErrors = {};
  generalMessage = '';
  private returnUrl = '/dashboard';

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
  }

  toggleAuthMode(): void {
    this.isSignup = !this.isSignup;
    this.isOtpMode = false;
    this.otpSent = false;
    this.clearErrors();
  }

  toggleOtpMode(): void {
    this.isOtpMode = !this.isOtpMode;
    this.otpSent = false;
    this.clearErrors();
  }

  private clearErrors(): void {
    this.errors = {};
    this.generalMessage = '';
  }

  requestOtp(): void {
    this.clearErrors();
    const phone = this.mobile.trim();
    if (!phone) {
      this.errors.mobile = 'Enter your mobile number';
      return;
    }
    this.isLoading = true;
    this.authService.requestLoginOtp(phone).subscribe({
      next: () => {
        this.isLoading = false;
        this.otpSent = true;
        this.generalMessage = 'Verification code sent to your mobile terminal / SMS.';
      },
      error: (err) => {
        this.isLoading = false;
        this.errors.mobile = err.error?.message || 'Failed to send OTP. Check mobile number.';
      }
    });
  }

  submitAuth(): void {
    this.clearErrors();
    if (this.isOtpMode) {
      this.doOtpLogin();
    } else if (this.isSignup) {
      this.doSignup();
    } else {
      this.doPasswordLogin();
    }
  }

  private doPasswordLogin(): void {
    const identifier = this.emailOrMobile.trim();
    if (!identifier) {
      this.errors.identifier = 'Enter your email or mobile number';
      return;
    }
    if (!this.password) {
      this.errors.password = 'Enter your password';
      return;
    }

    this.isLoading = true;
    this.authService.login({ identifier, password: this.password }).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.isLoading = false;
        if (err.status === 429) {
          this.generalMessage = 'Too many failed login attempts. Please wait a minute.';
        } else {
          this.generalMessage = err.error?.message || 'Invalid email or password.';
        }
      }
    });
  }

  private doOtpLogin(): void {
    const phone = this.mobile.trim();
    const code = this.otpCode.trim();
    if (!phone) {
      this.errors.mobile = 'Enter your mobile number';
      return;
    }
    if (!code || code.length !== 6) {
      this.errors.otp = 'Enter the 6-digit verification code';
      return;
    }

    this.isLoading = true;
    this.authService.verifyLoginOtp({ mobile: phone, otp: code }).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.isLoading = false;
        this.errors.otp = err.error?.message || 'Invalid or expired OTP code';
      }
    });
  }

  private doSignup(): void {
    const name = this.name.trim();
    const email = this.emailOrMobile.trim();

    if (!name) {
      this.errors.name = 'Enter your name';
      return;
    }
    if (!email || !email.includes('@')) {
      this.errors.identifier = 'Enter a valid email address';
      return;
    }
    if (!this.password || this.password.length < 6) {
      this.errors.password = 'Password must be at least 6 characters';
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.errors.confirmPassword = 'Passwords do not match';
      return;
    }

    this.isLoading = true;
    const req: RegisterRequest = {
      name,
      email,
      password: this.password,
      confirmPassword: this.confirmPassword
    };

    this.authService.register(req).subscribe({
      next: () => {
        this.isLoading = false;
        this.isSignup = false;
        this.generalMessage = 'Account created! Please check Mailpit (http://localhost:8025) to verify your email, or log in.';
      },
      error: (err) => {
        this.isLoading = false;
        this.generalMessage = err.error?.message || 'Registration failed. Please try again.';
      }
    });
  }
}
