import { Component, Output, EventEmitter, signal, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';
import { ApiResponse } from '../../../../core/services/patient.service';

@Component({
  selector: 'app-audio-capture',
  standalone: true,
  template: `
    @if (isRecording()) {
      <!-- Recording state -->
      <div class="flex items-center gap-2">
        <span class="relative flex h-3 w-3">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
        </span>
        <span class="text-sm text-red-600 font-medium tabular-nums">{{ formattedTime() }}</span>
        <button
          (click)="stopRecording()"
          class="p-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
          title="Detener grabación"
        >
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <rect x="6" y="6" width="12" height="12" rx="1"/>
          </svg>
        </button>
      </div>
    } @else if (isTranscribing()) {
      <!-- Transcribing state -->
      <div class="flex items-center gap-2">
        <svg class="animate-spin h-4 w-4 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span class="text-sm text-primary-600">Transcribiendo...</span>
      </div>
    } @else {
      <!-- Idle state -->
      <button
        (click)="startRecording()"
        [disabled]="!!errorMsg()"
        class="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors disabled:opacity-50"
        title="Grabar audio"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/>
        </svg>
      </button>
    }

    @if (errorMsg()) {
      <span class="text-xs text-red-500">{{ errorMsg() }}</span>
    }
  `,
})
export class AudioCaptureComponent implements OnDestroy {
  @Output() transcriptionReady = new EventEmitter<string>();

  isRecording = signal(false);
  isTranscribing = signal(false);
  errorMsg = signal<string | null>(null);
  recordingSeconds = signal(0);

  formattedTime = () => {
    const s = this.recordingSeconds();
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  ngOnDestroy(): void {
    this.cleanup();
  }

  async startRecording(): Promise<void> {
    this.errorMsg.set(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioChunks = [];
      this.mediaRecorder = new MediaRecorder(stream, { mimeType: this.getSupportedMimeType() });

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        this.sendAudioForTranscription();
      };

      this.mediaRecorder.start(1000); // Collect data every second
      this.isRecording.set(true);
      this.recordingSeconds.set(0);
      this.timerInterval = setInterval(() => {
        this.recordingSeconds.update((s) => s + 1);
      }, 1000);
    } catch {
      this.errorMsg.set('No se pudo acceder al micrófono');
    }
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    this.isRecording.set(false);
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private sendAudioForTranscription(): void {
    if (this.audioChunks.length === 0) return;

    this.isTranscribing.set(true);
    const blob = new Blob(this.audioChunks, { type: this.audioChunks[0].type });
    const formData = new FormData();
    formData.append('audio', blob, 'recording.webm');

    this.http
      .post<ApiResponse<{ text: string }>>(`${this.apiUrl}/ai/transcribe`, formData)
      .subscribe({
        next: (res) => {
          this.isTranscribing.set(false);
          if (res.data?.text) {
            this.transcriptionReady.emit(res.data.text);
          }
        },
        error: () => {
          this.isTranscribing.set(false);
          this.errorMsg.set('Error al transcribir el audio');
        },
      });
  }

  private getSupportedMimeType(): string {
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return 'audio/webm';
  }

  private cleanup(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }
}
