import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthStateService } from './auth-state.service';
import {
  LoginOtpRequest,
  LoginRequest,
  LoginResponse,
  RefreshResponse,
  RegisterRequest,
  RegisterResponse,
  VerifyOtpRequest
} from '../models/auth.dto';
import {
  ChangePasswordRequest,
  DeleteAccountRequest,
  ResumeDto,
  UpdateUserMeRequest,
  UserMeResponse
} from '../models/user-profile.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private authState = inject(AuthStateService);
  private authApiUrl = `${environment.apiUrl}/auth`;
  private userApiUrl = `${environment.apiUrl}/me`;

  public initializeAuth(): Observable<boolean> {
    return this.refresh().pipe(
      map(() => true),
      catchError(() => {
        this.authState.setUnauthenticated();
        return of(false);
      })
    );
  }

  public register(req: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.authApiUrl}/register`, req);
  }

  public verifyEmail(token: string): Observable<void> {
    return this.http.get<void>(`${this.authApiUrl}/verify`, { params: { token } });
  }

  public login(req: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.authApiUrl}/login`, req, {
      withCredentials: true
    }).pipe(
      tap((res) => {
        this.authState.setAuthenticated(res.accessToken);
      })
    );
  }

  public requestLoginOtp(mobile: string): Observable<void> {
    const req: LoginOtpRequest = { mobile };
    return this.http.post<void>(`${this.authApiUrl}/login-otp`, req);
  }

  public verifyLoginOtp(req: VerifyOtpRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.authApiUrl}/verify-mobile`, req, {
      withCredentials: true
    }).pipe(
      tap((res) => {
        this.authState.setAuthenticated(res.accessToken);
      })
    );
  }

  public refresh(): Observable<string> {
    return this.http.post<RefreshResponse>(`${this.authApiUrl}/refresh`, {}, {
      withCredentials: true,
      headers: {
        'X-Requested-With': 'XMLHttpRequest'
      }
    }).pipe(
      tap((res) => {
        this.authState.setAuthenticated(res.accessToken);
      }),
      map(res => res.accessToken),
      catchError(err => {
        this.authState.setUnauthenticated();
        throw err;
      })
    );
  }

  public requestPasswordReset(email: string): Observable<void> {
    return this.http.post<void>(`${this.authApiUrl}/password-reset-request`, { email });
  }

  public resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.authApiUrl}/password-reset`, { token, newPassword });
  }

  public logout(): Observable<void> {
    this.authState.setUnauthenticated();
    return this.http.post<void>(`${this.authApiUrl}/logout`, {}, {
      withCredentials: true
    }).pipe(
      catchError(() => of(void 0))
    );
  }

  // ---- /me User & Profile endpoints ----
  public getMe(): Observable<UserMeResponse> {
    return this.http.get<UserMeResponse>(this.userApiUrl);
  }

  public updateMe(req: UpdateUserMeRequest): Observable<UserMeResponse> {
    return this.http.put<UserMeResponse>(this.userApiUrl, req);
  }

  public changePassword(req: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.userApiUrl}/password`, req);
  }

  public deleteAccount(req: DeleteAccountRequest): Observable<void> {
    return this.http.post<void>(`${this.userApiUrl}/delete-account`, req).pipe(
      tap(() => {
        this.authState.setUnauthenticated();
      })
    );
  }

  public saveResume(text: string): Observable<ResumeDto> {
    return this.http.post<ResumeDto>(`${this.userApiUrl}/resume`, { text });
  }

  public uploadResumeFile(file: File): Observable<ResumeDto> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ResumeDto>(`${this.userApiUrl}/resume`, formData);
  }

  public deleteResume(): Observable<void> {
    return this.http.delete<void>(`${this.userApiUrl}/resume`);
  }

  public completeTour(): Observable<void> {
    return this.http.patch<void>(`${this.userApiUrl}/tour`, {});
  }
}
