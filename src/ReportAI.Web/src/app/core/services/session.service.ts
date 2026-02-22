import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from './patient.service';

export interface SessionListDto {
  id: string;
  sessionNumber: number;
  sessionDate: string;
  durationMinutes: number | null;
  inputMode: string;
  rawNotes: string | null;
  createdAt: string;
}

export interface SessionDetailDto {
  id: string;
  patientId: string;
  professionalId: string;
  sessionNumber: number;
  sessionDate: string;
  durationMinutes: number | null;
  inputMode: string;
  rawNotes: string | null;
  audioUrl: string | null;
  transcription: string | null;
  transcriptionReviewed: boolean;
  createdAt: string;
}

export interface CreateSessionDto {
  sessionDate: string;
  durationMinutes?: number | null;
  inputMode?: string;
  rawNotes?: string;
}

export interface UpsertSessionObjectiveDto {
  objectiveId: string;
  achievementLevel: string;
  notes?: string;
}

export interface AddSessionInstrumentDto {
  instrumentId: string;
  scores: Record<string, unknown>;
  observations?: string;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private baseUrl(patientId: string): string {
    return `${environment.apiUrl}/patients/${patientId}/sessions`;
  }

  constructor(private http: HttpClient) {}

  getSessionsByPatient(
    patientId: string,
    page = 1,
    pageSize = 20
  ): Observable<PagedResponse<SessionListDto>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PagedResponse<SessionListDto>>(
      this.baseUrl(patientId),
      { params }
    );
  }

  getSession(
    patientId: string,
    sessionId: string
  ): Observable<ApiResponse<SessionDetailDto>> {
    return this.http.get<ApiResponse<SessionDetailDto>>(
      `${this.baseUrl(patientId)}/${sessionId}`
    );
  }

  createSession(
    patientId: string,
    dto: CreateSessionDto
  ): Observable<ApiResponse<SessionDetailDto>> {
    return this.http.post<ApiResponse<SessionDetailDto>>(
      this.baseUrl(patientId),
      dto
    );
  }

  updateSession(
    patientId: string,
    sessionId: string,
    dto: Partial<CreateSessionDto>
  ): Observable<ApiResponse<SessionDetailDto>> {
    return this.http.put<ApiResponse<SessionDetailDto>>(
      `${this.baseUrl(patientId)}/${sessionId}`,
      dto
    );
  }

  deleteSession(
    patientId: string,
    sessionId: string
  ): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl(patientId)}/${sessionId}`
    );
  }

  upsertObjective(
    patientId: string,
    sessionId: string,
    dto: UpsertSessionObjectiveDto
  ): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(
      `${this.baseUrl(patientId)}/${sessionId}/objectives`,
      dto
    );
  }

  addInstrument(
    patientId: string,
    sessionId: string,
    dto: AddSessionInstrumentDto
  ): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(
      `${this.baseUrl(patientId)}/${sessionId}/instruments`,
      dto
    );
  }
}
