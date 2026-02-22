import { Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './patient.service';

// --- DTOs ---

export interface InitializeBuilderDto {
  patientId: string;
  templateId: string;
  reportType: string;
  sessionIds: string[];
}

export interface BuilderInitResult {
  reportId: string;
  sectionKeys: string[];
  sectionTitles: string[];
  sectionAiGenerated: boolean[];
}

export interface SectionGenerationResult {
  sectionKey: string;
  title: string;
  content: string;
  hasTable: boolean;
  tableData: any;
  durationMs: number;
}

export interface BuilderContextDto {
  patient: PatientSummary;
  sessions: SessionSummary[];
  activeObjectives: ObjectiveSummary[];
}

export interface PatientSummary {
  id: string;
  code: string | null;
  initials: string | null;
  diagnosisPrimary: string | null;
  diagnosisSecondary: string | null;
  intakeDate: string | null;
  status: string | null;
}

export interface SessionSummary {
  id: string;
  sessionNumber: number;
  date: string;
  durationMinutes: number | null;
  inputMode: string;
  notes: string | null;
  instruments: InstrumentSummary[];
  objectives: ObjectiveProgressSummary[];
  attachments: AttachmentSummary[];
}

export interface AttachmentSummary {
  id: string;
  fileName: string;
  fileType: string;
  mimeType: string;
  fileSizeBytes: number;
  description: string | null;
  url: string | null;
  createdAt: string;
}

export interface InstrumentSummary {
  name: string;
  scores: Record<string, any> | null;
  observations: string | null;
}

export interface ObjectiveProgressSummary {
  description: string;
  achievementLevel: string;
  notes: string | null;
}

export interface ObjectiveSummary {
  id: string;
  description: string;
  type: string;
  status: string;
}

export interface SuggestedSessionDto {
  id: string;
  sessionNumber: number;
  date: string;
  durationMinutes: number | null;
  inputMode: string;
  hasInstruments: boolean;
}

export interface FinalizeBuilderResult {
  valid: boolean;
  issues: string[];
  exportedFileUrl: string | null;
}

// --- Section state ---

export type SectionStatus =
  | 'pending'
  | 'generating'
  | 'generated'
  | 'editing'
  | 'confirmed';

export interface SectionState {
  key: string;
  title: string;
  aiGenerated: boolean;
  status: SectionStatus;
  content: string;
  hasTable: boolean;
  tableData: any;
  durationMs?: number;
}

export type BuilderStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'finalizing'
  | 'finalized'
  | 'error';

@Injectable({ providedIn: 'root' })
export class ReportBuilderService {
  private readonly apiUrl = environment.apiUrl;

  // --- Signals ---
  builderState = signal<BuilderStatus>('idle');
  reportId = signal<string | null>(null);
  sections = signal<SectionState[]>([]);
  currentSectionIndex = signal(0);
  sourceContext = signal<BuilderContextDto | null>(null);
  errorMessage = signal<string | null>(null);

  // --- Computed ---
  currentSection = computed(() => {
    const s = this.sections();
    const i = this.currentSectionIndex();
    return s[i] ?? null;
  });

  confirmedCount = computed(() =>
    this.sections().filter((s) => s.status === 'confirmed').length
  );

  totalSections = computed(() => this.sections().length);

  allConfirmed = computed(() =>
    this.sections().every((s) => s.status === 'confirmed')
  );

  canGoNext = computed(
    () => this.currentSectionIndex() < this.sections().length - 1
  );

  canGoPrev = computed(() => this.currentSectionIndex() > 0);

  constructor(private http: HttpClient) {}

  // --- API Methods ---

  initialize(
    dto: InitializeBuilderDto
  ): Observable<ApiResponse<BuilderInitResult>> {
    return this.http.post<ApiResponse<BuilderInitResult>>(
      `${this.apiUrl}/reports/builder/initialize`,
      dto
    );
  }

  getSourceContext(
    reportId: string
  ): Observable<ApiResponse<BuilderContextDto>> {
    return this.http.get<ApiResponse<BuilderContextDto>>(
      `${this.apiUrl}/reports/${reportId}/builder/context`
    );
  }

  generateSection(
    reportId: string,
    sectionKey: string
  ): Observable<ApiResponse<SectionGenerationResult>> {
    return this.http.post<ApiResponse<SectionGenerationResult>>(
      `${this.apiUrl}/reports/${reportId}/builder/section`,
      { sectionKey }
    );
  }

  regenerateSection(
    reportId: string,
    sectionKey: string,
    instruction?: string
  ): Observable<ApiResponse<SectionGenerationResult>> {
    return this.http.post<ApiResponse<SectionGenerationResult>>(
      `${this.apiUrl}/reports/${reportId}/builder/regenerate`,
      { sectionKey, instruction: instruction ?? null }
    );
  }

  finalize(
    reportId: string
  ): Observable<ApiResponse<FinalizeBuilderResult>> {
    return this.http.post<ApiResponse<FinalizeBuilderResult>>(
      `${this.apiUrl}/reports/${reportId}/builder/finalize`,
      {}
    );
  }

  suggestSessions(
    patientId: string,
    reportType?: string
  ): Observable<ApiResponse<SuggestedSessionDto[]>> {
    let params = new HttpParams();
    if (reportType) params = params.set('reportType', reportType);

    return this.http.get<ApiResponse<SuggestedSessionDto[]>>(
      `${this.apiUrl}/patients/${patientId}/sessions/suggest`,
      { params }
    );
  }

  // --- State management ---

  initSections(result: BuilderInitResult): void {
    const sectionStates: SectionState[] = result.sectionKeys.map(
      (key, i) => ({
        key,
        title: result.sectionTitles[i],
        aiGenerated: result.sectionAiGenerated[i],
        status: 'pending' as SectionStatus,
        content: '',
        hasTable: false,
        tableData: null,
      })
    );
    this.sections.set(sectionStates);
    this.currentSectionIndex.set(0);
    this.reportId.set(result.reportId);
    this.builderState.set('ready');
  }

  updateSectionStatus(key: string, status: SectionStatus): void {
    this.sections.update((sections) =>
      sections.map((s) => (s.key === key ? { ...s, status } : s))
    );
  }

  updateSectionContent(
    key: string,
    content: string,
    hasTable = false,
    tableData: any = null,
    durationMs?: number
  ): void {
    this.sections.update((sections) =>
      sections.map((s) =>
        s.key === key
          ? { ...s, content, hasTable, tableData, durationMs, status: 'generated' as SectionStatus }
          : s
      )
    );
  }

  setSectionEditing(key: string, content: string): void {
    this.sections.update((sections) =>
      sections.map((s) =>
        s.key === key ? { ...s, content, status: 'editing' as SectionStatus } : s
      )
    );
  }

  confirmSection(key: string): void {
    this.sections.update((sections) =>
      sections.map((s) =>
        s.key === key ? { ...s, status: 'confirmed' as SectionStatus } : s
      )
    );
  }

  unconfirmSection(key: string): void {
    this.sections.update((sections) =>
      sections.map((s) =>
        s.key === key ? { ...s, status: 'generated' as SectionStatus } : s
      )
    );
  }

  goToSection(index: number): void {
    if (index >= 0 && index < this.sections().length) {
      this.currentSectionIndex.set(index);
    }
  }

  goNext(): void {
    if (this.canGoNext()) {
      this.currentSectionIndex.update((i) => i + 1);
    }
  }

  goPrev(): void {
    if (this.canGoPrev()) {
      this.currentSectionIndex.update((i) => i - 1);
    }
  }

  reset(): void {
    this.builderState.set('idle');
    this.reportId.set(null);
    this.sections.set([]);
    this.currentSectionIndex.set(0);
    this.sourceContext.set(null);
    this.errorMessage.set(null);
  }
}
