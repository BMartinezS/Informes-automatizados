import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './patient.service';

export interface StepProgress {
  stepNumber: number;
  stepName: string;
  status: 'pending' | 'running' | 'completed' | 'fallback' | 'failed';
  durationMs?: number;
  fallbackReason?: string;
}

export interface GenerationState {
  status: 'idle' | 'running' | 'completed' | 'failed';
  reportId: string | null;
  steps: StepProgress[];
  errorMessage: string | null;
}

const PIPELINE_STEPS = [
  { stepNumber: 1, stepName: 'Preparación de contexto' },
  { stepNumber: 2, stepName: 'Estructuración' },
  { stepNumber: 3, stepName: 'Generación de tablas' },
  { stepNumber: 4, stepName: 'Interpretación clínica' },
  { stepNumber: 5, stepName: 'Redacción final' },
  { stepNumber: 6, stepName: 'Generación de documento' },
  { stepNumber: 7, stepName: 'Validación automática' },
];

@Injectable({ providedIn: 'root' })
export class GenerationService {
  private readonly apiUrl = environment.apiUrl;
  private ws: WebSocket | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private wsConnected = false;
  private wsMessageReceived = false;
  private wsTimeout: ReturnType<typeof setTimeout> | null = null;

  state = signal<GenerationState>({
    status: 'idle',
    reportId: null,
    steps: [],
    errorMessage: null,
  });

  private completedSubject = new Subject<string>();
  completed$ = this.completedSubject.asObservable();

  constructor(private http: HttpClient) {}

  startGeneration(reportId: string): Observable<ApiResponse<{ jobId: string; reportId: string }>> {
    this.state.set({
      status: 'running',
      reportId,
      steps: PIPELINE_STEPS.map((s) => ({ ...s, status: 'pending' as const })),
      errorMessage: null,
    });

    this.connectWebSocket(reportId);

    return this.http.post<ApiResponse<{ jobId: string; reportId: string }>>(
      `${this.apiUrl}/reports/${reportId}/generate`,
      {}
    );
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.wsTimeout) {
      clearTimeout(this.wsTimeout);
      this.wsTimeout = null;
    }
    this.stopPolling();
  }

  private connectWebSocket(reportId: string): void {
    this.disconnect();
    this.wsConnected = false;
    this.wsMessageReceived = false;

    // Always start polling as primary feedback mechanism.
    // WebSocket/SignalR messages will provide real-time step updates if available,
    // but polling ensures we always detect completion/failure.
    this.startPolling(reportId);
  }

  private startPolling(reportId: string): void {
    if (this.pollTimer) return; // Ya está polling

    this.pollTimer = setInterval(() => {
      this.http
        .get<ApiResponse<{ status: string; generatedContent: any }>>(`${this.apiUrl}/reports/${reportId}`)
        .subscribe({
          next: (res) => {
            const report = res.data;
            const current = this.state();

            if (report.status === 'completed' || report.status === 'approved' || report.status === 'review') {
              // Marcar todos los pasos como completados
              this.state.set({
                ...current,
                status: 'completed',
                steps: current.steps.map((s) => ({ ...s, status: 'completed' as const })),
              });
              this.completedSubject.next(reportId);
              this.stopPolling();
            } else if (report.status === 'failed') {
              this.state.set({
                ...current,
                status: 'failed',
                errorMessage: 'La generación del informe falló. Intente nuevamente.',
              });
              this.stopPolling();
            }
            // Si sigue en draft/generating, seguir polling
          },
          error: () => {
            // Error de red — seguir intentando
          },
        });
    }, 3000); // Cada 3 segundos
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private handleMessage(msg: { type: string; [key: string]: any }): void {
    const current = this.state();

    switch (msg.type) {
      case 'StepStarted':
        this.updateStep(msg['stepNumber'], { status: 'running' });
        break;

      case 'StepCompleted':
        this.updateStep(msg['stepNumber'], {
          status: 'completed',
          durationMs: msg['durationMs'],
        });
        break;

      case 'StepFallback':
        this.updateStep(msg['stepNumber'], {
          status: 'fallback',
          fallbackReason: msg['fallbackReason'],
        });
        break;

      case 'GenerationComplete':
        this.state.set({
          ...current,
          status: 'completed',
        });
        this.completedSubject.next(msg['reportId'] || current.reportId || '');
        this.disconnect();
        break;

      case 'GenerationFailed':
        this.state.set({
          ...current,
          status: 'failed',
          errorMessage: msg['errorMessage'] || 'Error desconocido',
        });
        this.disconnect();
        break;
    }
  }

  private updateStep(stepNumber: number, update: Partial<StepProgress>): void {
    const current = this.state();
    const steps = current.steps.map((s) =>
      s.stepNumber === stepNumber ? { ...s, ...update } : s
    );
    this.state.set({ ...current, steps });
  }
}
