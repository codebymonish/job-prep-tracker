import { TestBed, ComponentFixture } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ResetPasswordComponent } from './reset-password.component';
import { AuthService } from '../../../core/services/auth.service';
import { AuthStateService } from '../../../core/services/auth-state.service';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder } from '@angular/forms';

describe('ResetPasswordComponent', () => {
  let component: ResetPasswordComponent;
  let fixture: ComponentFixture<ResetPasswordComponent>;
  let routerSpy: jasmine.SpyObj<Router>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['resetPassword']);
    const authStateSpy = jasmine.createSpyObj('AuthStateService', ['setUnauthenticated']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree']);

    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        FormBuilder,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: AuthStateService, useValue: authStateSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: {
                get: (key: string) => key === 'token' ? 'test-token' : null
              }
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
  });

  function enterPassword(password: string): void {
    component.newPassword = password;
    component.confirmNewPassword = password;
  }

  function failWith(status: number, error: unknown): void {
    authServiceSpy.resetPassword.and.returnValue(throwError(() => new HttpErrorResponse({ status, error })));
  }

  it('cleans up URL using Angular Router replaceUrl', () => {
    fixture.detectChanges(); // calls ngOnInit

    expect(routerSpy.navigate).toHaveBeenCalledWith([], jasmine.objectContaining({
      replaceUrl: true,
      queryParams: {},
      preserveFragment: false
    }));
  });

  it('submits the token from the link and shows the success state', () => {
    authServiceSpy.resetPassword.and.returnValue(of(void 0));
    fixture.detectChanges();
    enterPassword('Nine@4321');

    component.submitReset();

    expect(authServiceSpy.resetPassword).toHaveBeenCalledWith('test-token', 'Nine@4321');
    expect(component.isSuccess).toBeTrue();
    expect(component.generalError).toBe('');
  });

  it('requires an uppercase letter, matching the backend rule, without calling the API', () => {
    fixture.detectChanges();
    enterPassword('nine@4321');

    component.submitReset();

    expect(component.errors.newPassword).toBe('Password must contain at least one uppercase letter and one number');
    expect(authServiceSpy.resetPassword).not.toHaveBeenCalled();
  });

  it('rejects passwords longer than the backend maximum of 72 characters', () => {
    fixture.detectChanges();
    enterPassword('A1' + 'x'.repeat(71));

    component.submitReset();

    expect(component.errors.newPassword).toBe('Password must be 8 to 72 characters');
    expect(authServiceSpy.resetPassword).not.toHaveBeenCalled();
  });

  it('on 400 invalid-token shows the invalid-link message and offers a new link', () => {
    failWith(400, { type: 'https://api.jobtracker.app/errors/invalid-token', detail: 'irrelevant' });
    fixture.detectChanges();
    enterPassword('Nine@4321');

    component.submitReset();
    fixture.detectChanges();

    expect(component.isInvalidToken).toBeTrue();
    expect(component.generalError).toContain('invalid, has expired, or has already been used');
    const requestLink: HTMLElement | null = fixture.nativeElement.querySelector('button[routerLink="/auth/forgot-password"]');
    expect(requestLink?.textContent).toContain('Request a new link');
  });

  it('shows a backend password-rule error under the field instead of blaming the link', () => {
    failWith(400, {
      type: 'https://api.jobtracker.app/errors/validation-failed',
      detail: 'Validation failed',
      errors: { newPassword: 'must contain at least one uppercase letter' }
    });
    fixture.detectChanges();
    enterPassword('Nine@4321');

    component.submitReset();

    expect(component.errors.newPassword).toBe('Password must contain at least one uppercase letter');
    expect(component.isInvalidToken).toBeFalse();
    expect(component.generalError).toBe('');
  });

  it('does not report a 404 as an expired link', () => {
    failWith(404, { type: 'https://api.jobtracker.app/errors/not-found', detail: 'No endpoint POST /api/v1/auth/password-reset' });
    fixture.detectChanges();
    enterPassword('Nine@4321');

    component.submitReset();

    expect(component.isInvalidToken).toBeFalse();
    expect(component.generalError).toBe('Something went wrong while resetting your password. Please try again.');
  });

  it('explains when the server cannot be reached', () => {
    failWith(0, new ProgressEvent('error'));
    fixture.detectChanges();
    enterPassword('Nine@4321');

    component.submitReset();

    expect(component.generalError).toBe('Cannot reach the server. Check your connection and try again.');
  });
});
