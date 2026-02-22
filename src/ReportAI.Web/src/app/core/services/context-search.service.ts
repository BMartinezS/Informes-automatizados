import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './patient.service';

export interface ContextSearchResult {
  sourceType: string;
  contentText: string;
  similarity: number | null;
  metadata: Record<string, any> | null;
  sessionDate: string | null;
  instrumentName: string | null;
}

export interface ContextSearchResponse {
  results: ContextSearchResult[];
  query: string;
}

@Injectable({ providedIn: 'root' })
export class ContextSearchService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  search(
    patientId: string,
    query: string,
    limit = 5
  ): Observable<ApiResponse<ContextSearchResponse>> {
    const params = new HttpParams()
      .set('query', query)
      .set('limit', limit.toString());

    return this.http.get<ApiResponse<ContextSearchResponse>>(
      `${this.apiUrl}/patients/${patientId}/context/search`,
      { params }
    );
  }
}
