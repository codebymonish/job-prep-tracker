export interface LoginRequest {
  email?: string;
  mobile?: string;
  identifier?: string;
  password?: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
}

export interface RegisterRequest {
  name: string;
  email?: string;
  mobile?: string;
  password?: string;
  confirmPassword?: string;
}

export interface RegisterResponse {
  id: string;
  email?: string;
  mobile?: string;
  status: string;
}

export interface RefreshResponse {
  accessToken: string;
  expiresIn: number;
}

export interface LoginOtpRequest {
  mobile: string;
}

export interface VerifyOtpRequest {
  mobile: string;
  otp: string;
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  correlationId?: string;
  errors?: Record<string, string>;
}
