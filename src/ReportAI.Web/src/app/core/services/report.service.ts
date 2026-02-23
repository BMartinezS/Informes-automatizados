import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from './patient.service';

export interface ReportListDto {
  id: string;
  patientId: string;
  patientCode: string | null;
  patientInitials: string | null;
  reportType: string;
  status: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReportDetailDto {
  id: string;
  patientId: string;
  professionalId: string;
  sessionId: string | null;
  templateId: string;
  reportType: string;
  version: number;
  status: string;
  builderMode: string;
  generatedContent: Record<string, any> | null;
  finalContent: Record<string, any> | null;
  sectionsConfirmed: string[];
  validationAnswers: Record<string, any> | null;
  generationMetadata: Record<string, any> | null;
  exportedFileUrl: string | null;
  exportedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReportDto {
  patientId: string;
  sessionId?: string;
  templateId: string;
  reportType: string;
}

export interface TemplateListDto {
  id: string;
  name: string;
  reportType: string;
  specialtyTags: string[];
  version: number;
  isCurrent: boolean;
  active: boolean;
  isSystemTemplate: boolean;
  description: string | null;
}

export interface TemplateDetailDto {
  id: string;
  name: string;
  reportType: string;
  specialtyTags: string[];
  version: number;
  isCurrent: boolean;
  sections: Record<string, any>;
  docxTemplateUrl: string | null;
  active: boolean;
  isSystemTemplate: boolean;
  description: string | null;
  autoSelectRules: Record<string, any> | null;
  examplePreview: string | null;
}

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly reportsUrl = `${environment.apiUrl}/reports`;
  private readonly templatesUrl = `${environment.apiUrl}/templates`;

  constructor(private http: HttpClient) {}

  // Reports
  getReports(
    page = 1,
    pageSize = 20,
    status?: string,
    patientId?: string
  ): Observable<PagedResponse<ReportListDto>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    if (status) params = params.set('status', status);
    if (patientId) params = params.set('patientId', patientId);

    return this.http.get<PagedResponse<ReportListDto>>(this.reportsUrl, { params });
  }

  getReport(id: string): Observable<ApiResponse<ReportDetailDto>> {
    return this.http.get<ApiResponse<ReportDetailDto>>(`${this.reportsUrl}/${id}`);
  }

  createReport(dto: CreateReportDto): Observable<ApiResponse<ReportDetailDto>> {
    return this.http.post<ApiResponse<ReportDetailDto>>(this.reportsUrl, dto);
  }

  updateSection(reportId: string, sectionKey: string, content: string): Observable<ApiResponse<ReportDetailDto>> {
    return this.http.put<ApiResponse<ReportDetailDto>>(`${this.reportsUrl}/${reportId}/sections`, {
      sectionKey,
      content,
    });
  }

  confirmSection(reportId: string, sectionKey: string): Observable<ApiResponse<ReportDetailDto>> {
    return this.http.post<ApiResponse<ReportDetailDto>>(`${this.reportsUrl}/${reportId}/sections/confirm`, {
      sectionKey,
    });
  }

  deleteReport(id: string): Observable<void> {
    return this.http.delete<void>(`${this.reportsUrl}/${id}`);
  }

  exportReport(reportId: string): Observable<Blob> {
    return this.http.get(`${this.reportsUrl}/${reportId}/export`, {
      responseType: 'blob',
    });
  }

  adjustSection(
    reportId: string,
    sectionKey: string,
    instruction: string,
    currentContent: string
  ): Observable<ApiResponse<ReportDetailDto>> {
    return this.http.post<ApiResponse<ReportDetailDto>>(
      `${this.reportsUrl}/${reportId}/sections/adjust`,
      { sectionKey, instruction, currentContent }
    );
  }

  // Templates
  getTemplates(reportType?: string, specialty?: string): Observable<ApiResponse<TemplateListDto[]>> {
    let params = new HttpParams();
    if (reportType) params = params.set('reportType', reportType);
    if (specialty) params = params.set('specialty', specialty);

    return this.http.get<ApiResponse<TemplateListDto[]>>(this.templatesUrl, { params });
  }

  getTemplate(id: string): Observable<ApiResponse<TemplateDetailDto>> {
    return this.http.get<ApiResponse<TemplateDetailDto>>(`${this.templatesUrl}/${id}`);
  }
}
