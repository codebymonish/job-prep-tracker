import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { AuthService } from './core/services/auth.service';
import { AuthStateService } from './core/services/auth-state.service';
import { ThemeService } from './core/services/theme.service';
import { ToastService } from './core/services/toast.service';
import { ApplicationService } from './core/services/application.service';
import { provideRouter } from '@angular/router';
import { of, BehaviorSubject } from 'rxjs';
import { AuthState } from './core/models/auth-state.model';

describe('App', () => {
  beforeEach(async () => {
    const initialState: AuthState = {
      status: 'UNAUTHENTICATED',
      accessToken: null,
      tokenExpiresAt: null,
      user: null
    };
    const stateSubject = new BehaviorSubject<AuthState>(initialState);

    const mockAuthService = jasmine.createSpyObj('AuthService', ['initializeAuth', 'logout', 'getMe']);
    mockAuthService.initializeAuth.and.returnValue(of(false));
    mockAuthService.logout.and.returnValue(of(undefined));
    mockAuthService.getMe.and.returnValue(of({ name: 'Test User', email: 'test@example.com' }));

    const mockAuthState = jasmine.createSpyObj('AuthStateService', [], {
      state$: stateSubject.asObservable(),
      snapshot: initialState
    });

    const mockThemeService = jasmine.createSpyObj('ThemeService', ['setTheme', 'cycleTheme'], {
      theme$: of('light'),
      currentTheme: 'light'
    });

    const mockToastService = jasmine.createSpyObj('ToastService', ['show', 'dismiss', 'triggerAction'], {
      toasts$: of([])
    });

    const mockAppService = jasmine.createSpyObj('ApplicationService', ['checkDuplicate', 'create', 'exportCsv']);

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: AuthStateService, useValue: mockAuthState },
        { provide: ThemeService, useValue: mockThemeService },
        { provide: ToastService, useValue: mockToastService },
        { provide: ApplicationService, useValue: mockAppService }
      ]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });
});
