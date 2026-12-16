import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApplicationDetail,
  ApplicationStats,
  ApplicationStatus,
  ApplicationStatusHistory,
  ApplicationSummary,
  CreateApplicationRequest,
  DuplicateCheckResponse,
  PagedResponse,
  UpdateApplicationRequest,
  UpdateStatusRequest
} from '../models/application.model';

@Injectable({
  providedIn: 'root'
})
export class ApplicationService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/applications`;

  list(page: number = 0, size: number = 50, status?: ApplicationStatus, query?: string): Observable<PagedResponse<ApplicationSummary>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (status) {
      params = params.set('status', status);
    }
    if (query && query.trim()) {
      params = params.set('query', query.trim());
    }
    return this.http.get<PagedResponse<ApplicationSummary>>(this.apiUrl, { params });
  }

  getById(id: string): Observable<ApplicationDetail> {
    return this.http.get<ApplicationDetail>(`${this.apiUrl}/${id}`);
  }

  create(request: CreateApplicationRequest): Observable<ApplicationDetail> {
    return this.http.post<ApplicationDetail>(this.apiUrl, request);
  }

  update(id: string, request: UpdateApplicationRequest): Observable<ApplicationDetail> {
    return this.http.put<ApplicationDetail>(`${this.apiUrl}/${id}`, request);
  }

  updateStatus(id: string, request: UpdateStatusRequest): Observable<ApplicationDetail> {
    return this.http.patch<ApplicationDetail>(`${this.apiUrl}/${id}/status`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  restore(id: string): Observable<ApplicationDetail> {
    return this.http.post<ApplicationDetail>(`${this.apiUrl}/${id}/restore`, {});
  }

  getHistory(id: string): Observable<ApplicationStatusHistory[]> {
    return this.http.get<ApplicationStatusHistory[]>(`${this.apiUrl}/${id}/history`);
  }

  checkDuplicate(company: string, roleTitle: string): Observable<DuplicateCheckResponse> {
    const params = new HttpParams()
      .set('company', company.trim())
      .set('roleTitle', roleTitle.trim());
    return this.http.get<DuplicateCheckResponse>(`${this.apiUrl}/check-duplicate`, { params });
  }

  getStats(): Observable<ApplicationStats> {
    return this.http.get<ApplicationStats>(`${this.apiUrl}/stats`);
  }

  exportCsv(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/export`, {
      responseType: 'blob'
    });
  }

  importCsv(file: File): Observable<{ totalRows: number; imported: number; errors: string[] }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ totalRows: number; imported: number; errors: string[] }>(
      `${this.apiUrl}/import`,
      formData
    );
  }
}
