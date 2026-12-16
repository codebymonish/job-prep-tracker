export type ApplicationStatus =
  'APPLIED' | 'INTERVIEWING' | 'OFFER' | 'REJECTED' | 'WITHDRAWN';

export interface ApplicationStatusHistory {
  id?: string;
  applicationId?: string;
  fromStatus: ApplicationStatus;
  toStatus: ApplicationStatus;
  changedAt: string;
}

export interface ApplicationSummary {
  id: string;
  company: string;
  roleTitle: string;
  status: ApplicationStatus;
  appliedDate: string;
  source?: string;
  followUpDate?: string | null;
  location?: string | null;
  salary?: string | null;
  jobLink?: string | null;
  notes?: string | null;
  version: number;
  createdAt: string;
  updatedAt?: string;
}

export interface ApplicationDetail extends ApplicationSummary {
  jdText: string | null;
  statusHistory?: ApplicationStatusHistory[];
}

export interface CreateApplicationRequest {
  company: string;
  roleTitle: string;
  jdText?: string | null;
  appliedDate?: string | null;
  source?: string | null;
  followUpDate?: string | null;
  location?: string | null;
  salary?: string | null;
  jobLink?: string | null;
  notes?: string | null;
}

export interface UpdateApplicationRequest {
  company: string;
  roleTitle: string;
  jdText?: string | null;
  appliedDate?: string | null;
  source?: string | null;
  followUpDate?: string | null;
  location?: string | null;
  salary?: string | null;
  jobLink?: string | null;
  notes?: string | null;
  version: number;
}

export interface UpdateStatusRequest {
  status: ApplicationStatus;
  version: number;
}

export interface DuplicateCheckResponse {
  duplicate: boolean;
  existingId?: string;
  message?: string;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: ['INTERVIEWING', 'REJECTED', 'WITHDRAWN'],
  INTERVIEWING: ['OFFER', 'REJECTED', 'WITHDRAWN'],
  OFFER: [],
  REJECTED: [],
  WITHDRAWN: []
};

export interface ApplicationStats {
  total: number;
  applied: number;
  interviewing: number;
  offer: number;
  rejected: number;
  withdrawn: number;
}
