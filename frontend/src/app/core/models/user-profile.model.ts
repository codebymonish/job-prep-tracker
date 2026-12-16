export interface ResumeDto {
  text: string;
  updatedAt?: string;
}

export interface UserMeResponse {
  id: string;
  name: string;
  email?: string;
  mobile?: string;
  role: string;
  status: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  tourCompleted: boolean;
  portalLinks?: Record<string, string>;
  resume?: ResumeDto;
  theme?: string;
  textSize?: string;
  density?: string;
}

export interface UpdateUserMeRequest {
  name?: string;
  portalLinks?: Record<string, string>;
  theme?: string;
  textSize?: string;
  density?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface DeleteAccountRequest {
  confirmation: string;
}
