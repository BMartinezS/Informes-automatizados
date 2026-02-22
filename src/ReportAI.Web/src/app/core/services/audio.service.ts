import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './patient.service';

export interface TranscriptionSegment {
  start: number;
  end: number;
  text: string;
  confidence: number;
}

export interface TranscriptionResult {
  transcription: string;
  durationSeconds: number;
  segments: TranscriptionSegment[];
}

@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  uploadAudio(patientId: string, sessionId: string, file: File): Observable<ApiResponse<{ audioUrl: string }>> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<ApiResponse<{ audioUrl: string }>>(
      `${this.apiUrl}/patients/${patientId}/sessions/${sessionId}/audio`,
      formData
    );
  }

  transcribe(patientId: string, sessionId: string): Observable<ApiResponse<TranscriptionResult>> {
    return this.http.post<ApiResponse<TranscriptionResult>>(
      `${this.apiUrl}/patients/${patientId}/sessions/${sessionId}/transcribe`,
      {}
    );
  }
}
