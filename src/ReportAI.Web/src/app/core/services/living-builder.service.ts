import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject, debounceTime, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './patient.service';
import {
  BuilderContextDto,
  FinalizeBuilderResult,
  InitializeBuilderDto,
} from './report-builder.service';

// --- DTOs ---

export interface LivingBuilderInitResult {
  reportId: string;
  contentFormat: string;
}

export interface DocumentContentDto {
  content: any;
  updatedAt: string;
}

export interface SaveDocumentContentDto {
  content: any;
  plainText: string | null;
}

@Injectable({ providedIn: 'root' })
export class LivingBuilderService {
  private readonly apiUrl = environment.apiUrl;

  // --- Signals ---
  reportId = signal<string | null>(null);
  editorContent = signal<any>(null);
  builderContext = signal<BuilderContextDto | null>(null);
  isDirty = signal(false);
  isSaving = signal(false);
  isLoading = signal(false);
  error = signal<string | null>(null);

  // --- Computed ---
  hasContent = computed(() => this.editorContent() !== null);

  // --- Autosave ---
  private saveSubject = new Subject<{ reportId: string; content: any; plainText: string }>();

  constructor(private http: HttpClient) {
    this.saveSubject
      .pipe(
        debounceTime(2000),
        tap(() => this.isSaving.set(true)),
        switchMap(({ reportId, content, plainText }) =>
          this.saveContentHttp(reportId, { content, plainText })
        )
      )
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isDirty.set(false);
        },
        error: () => {
          this.isSaving.set(false);
        },
      });
  }

  // --- API Methods ---

  initialize(
    dto: InitializeBuilderDto
  ): Observable<ApiResponse<LivingBuilderInitResult>> {
    return this.http.post<ApiResponse<LivingBuilderInitResult>>(
      `${this.apiUrl}/reports/living/initialize`,
      dto
    );
  }

  loadContent(reportId: string): Observable<ApiResponse<DocumentContentDto>> {
    return this.http.get<ApiResponse<DocumentContentDto>>(
      `${this.apiUrl}/reports/${reportId}/living/content`
    );
  }

  private saveContentHttp(
    reportId: string,
    dto: SaveDocumentContentDto
  ): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(
      `${this.apiUrl}/reports/${reportId}/living/content`,
      dto
    );
  }

  loadContext(
    reportId: string
  ): Observable<ApiResponse<BuilderContextDto>> {
    return this.http.get<ApiResponse<BuilderContextDto>>(
      `${this.apiUrl}/reports/${reportId}/living/context`
    );
  }

  finalize(
    reportId: string
  ): Observable<ApiResponse<FinalizeBuilderResult>> {
    return this.http.post<ApiResponse<FinalizeBuilderResult>>(
      `${this.apiUrl}/reports/${reportId}/living/finalize`,
      {}
    );
  }

  // --- State management ---

  triggerAutosave(content: any, plainText: string): void {
    const id = this.reportId();
    if (!id) return;
    this.isDirty.set(true);
    this.editorContent.set(content);
    this.saveSubject.next({ reportId: id, content, plainText });
  }

  forceSave(): void {
    const id = this.reportId();
    const content = this.editorContent();
    if (!id || !content) return;

    this.isSaving.set(true);
    this.saveContentHttp(id, { content, plainText: null }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.isDirty.set(false);
      },
      error: () => this.isSaving.set(false),
    });
  }

  reset(): void {
    this.reportId.set(null);
    this.editorContent.set(null);
    this.builderContext.set(null);
    this.isDirty.set(false);
    this.isSaving.set(false);
    this.isLoading.set(false);
    this.error.set(null);
  }
}
