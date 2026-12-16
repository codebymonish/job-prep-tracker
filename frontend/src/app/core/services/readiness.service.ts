import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AnalyseRequest, AnalyseResponse, JobReadinessResponse } from '../models/readiness.model';

@Injectable({
  providedIn: 'root'
})
export class ReadinessService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/readiness`;

  analyse(jobIds: string[]): Observable<AnalyseResponse> {
    const req: AnalyseRequest = { jobIds };
    return this.http.post<AnalyseResponse>(`${this.apiUrl}/analyse`, req);
  }

  getResults(jobId?: string): Observable<JobReadinessResponse[]> {
    let params = new HttpParams();
    if (jobId) {
      params = params.set('jobId', jobId);
    }
    return this.http.get<JobReadinessResponse[]>(`${this.apiUrl}/results`, { params });
  }
}
