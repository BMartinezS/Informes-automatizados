import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './patient.service';
import { AttachmentSummary } from './report-builder.service';

export interface UploadAttachmentResult {
  id: string;
  fileName: string;
  fileType: string;
  url: string | null;
}

@Injectable({ providedIn: 'root' })
export class AttachmentService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  upload(
    sessionId: string,
    file: File,
    description?: string
  ): Observable<ApiResponse<UploadAttachmentResult>> {
    const formData = new FormData();
    formData.append('file', file);
    if (description) {
      formData.append('description', description);
    }

    return this.http.post<ApiResponse<UploadAttachmentResult>>(
      `${this.apiUrl}/sessions/${sessionId}/attachments`,
      formData
    );
  }

  list(sessionId: string): Observable<ApiResponse<AttachmentSummary[]>> {
    return this.http.get<ApiResponse<AttachmentSummary[]>>(
      `${this.apiUrl}/sessions/${sessionId}/attachments`
    );
  }

  delete(sessionId: string, attachmentId: string): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(
      `${this.apiUrl}/sessions/${sessionId}/attachments/${attachmentId}`
    );
  }

  getUrl(sessionId: string, attachmentId: string): Observable<ApiResponse<{ url: string }>> {
    return this.http.get<ApiResponse<{ url: string }>>(
      `${this.apiUrl}/sessions/${sessionId}/attachments/${attachmentId}/url`
    );
  }
}
