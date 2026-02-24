import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TemplateListDto {
  id: string;
  name: string;
  reportType: string;
  specialtyTags: string[];
  version: number;
  isCurrent: boolean;
  active: boolean;
  isSystemTemplate: boolean;
  parentTemplateId: string | null;
  description: string | null;
  sectionCount: number;
  examplePreview: string | null;
}

export interface TemplateSection {
  key: string;
  title: string;
  description: string | null;
  required: boolean;
  ai_generated: boolean;
  requires_confirmation: boolean;
  prompt_hint: string | null;
}

export interface TemplateDetailDto {
  id: string;
  name: string;
  reportType: string;
  specialtyTags: string[];
  version: number;
  isCurrent: boolean;
  sections: { sections: TemplateSection[] };
  docxTemplateUrl: string | null;
  active: boolean;
  isSystemTemplate: boolean;
  parentTemplateId: string | null;
  description: string | null;
  autoSelectRules: Record<string, any> | null;
  examplePreview: string | null;
}

export interface CreateTemplateDto {
  name: string;
  reportType: string;
  specialtyTags: string[];
  sections: { sections: TemplateSection[] };
  description?: string;
}

export interface UpdateTemplateDto {
  name?: string;
  reportType?: string;
  specialtyTags?: string[];
  sections?: { sections: TemplateSection[] };
  active?: boolean;
  description?: string;
}

export interface TemplateInferenceResult {
  templateId: string;
  templateName: string;
  reportType: string;
  confidence: number;
  reason: string;
}

export interface ApiResponse<T> {
  data: T;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly apiUrl = `${environment.apiUrl}/templates`;

  constructor(private http: HttpClient) {}

  getTemplates(reportType?: string, specialty?: string): Observable<ApiResponse<TemplateListDto[]>> {
    let params = new HttpParams();
    if (reportType) params = params.set('reportType', reportType);
    if (specialty) params = params.set('specialty', specialty);

    return this.http.get<ApiResponse<TemplateListDto[]>>(this.apiUrl, { params });
  }

  getTemplate(id: string): Observable<ApiResponse<TemplateDetailDto>> {
    return this.http.get<ApiResponse<TemplateDetailDto>>(`${this.apiUrl}/${id}`);
  }

  createTemplate(dto: CreateTemplateDto): Observable<ApiResponse<TemplateDetailDto>> {
    return this.http.post<ApiResponse<TemplateDetailDto>>(this.apiUrl, dto);
  }

  updateTemplate(id: string, dto: UpdateTemplateDto): Observable<ApiResponse<TemplateDetailDto>> {
    return this.http.put<ApiResponse<TemplateDetailDto>>(`${this.apiUrl}/${id}`, dto);
  }

  deleteTemplate(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  duplicateTemplate(id: string): Observable<ApiResponse<TemplateDetailDto>> {
    return this.http.post<ApiResponse<TemplateDetailDto>>(`${this.apiUrl}/${id}/duplicate`, {});
  }

  getSystemTemplates(): Observable<ApiResponse<TemplateListDto[]>> {
    return this.http.get<ApiResponse<TemplateListDto[]>>(`${this.apiUrl}/system`);
  }

  customizeTemplate(id: string): Observable<ApiResponse<TemplateDetailDto>> {
    return this.http.post<ApiResponse<TemplateDetailDto>>(`${this.apiUrl}/${id}/customize`, {});
  }

  resetTemplate(id: string): Observable<ApiResponse<TemplateDetailDto>> {
    return this.http.post<ApiResponse<TemplateDetailDto>>(`${this.apiUrl}/${id}/reset`, {});
  }

  inferTemplate(patientId: string, sessionId?: string): Observable<ApiResponse<TemplateInferenceResult[]>> {
    return this.http.post<ApiResponse<TemplateInferenceResult[]>>(`${this.apiUrl}/infer`, {
      patientId,
      sessionId: sessionId || null,
    });
  }
}
