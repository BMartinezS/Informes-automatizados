import { Component, signal, input, output, inject } from '@angular/core';
import { AudioService } from '../../../core/services/audio.service';
import { switchMap } from 'rxjs';

@Component({
  selector: 'app-audio-recorder',
  standalone: true,
  template: `
    <div class="bg-white rounded-lg border border-gray-200 p-4">
      <h3 class="text-sm font-medium text-gray-700 mb-3">Audio</h3>

      @if (!recording() && !audioFile()) {
        <div class="flex gap-3">
          <button (click)="startRecording()"
                  class="flex items-center gap-2 px-4 py-2 bg-red-500 text-white text-sm font-medium rounded-lg hover:bg-red-600">
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8h-2a5 5 0 01-10 0H3a7.001 7.001 0 006 6.93V17H6v2h8v-2h-3v-2.07z"/>
            </svg>
            Grabar
          </button>
          <label class="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 cursor-pointer">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
            </svg>
            Subir archivo
            <input type="file" accept="audio/*" (change)="onFileSelected($event)" class="hidden" />
          </label>
        </div>
      }

      @if (recording()) {
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-2">
            <span class="relative flex h-3 w-3">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
            <span class="text-sm text-red-600 font-medium">Grabando... {{ recordingDuration() }}s</span>
          </div>
          <button (click)="stopRecording()"
                  class="px-4 py-2 bg-gray-800 text-white text-sm font-medium rounded-lg hover:bg-gray-900">
            Detener
          </button>
        </div>
      }

      @if (audioFile()) {
        <div class="space-y-3">
          <div class="flex items-center gap-3">
            <div class="flex-1">
              <p class="text-sm text-gray-700 font-medium">{{ audioFile()!.name }}</p>
              <p class="text-xs text-gray-500">{{ (audioFile()!.size / 1024 / 1024).toFixed(1) }} MB</p>
            </div>
            <button (click)="removeAudio()"
                    class="text-sm text-red-600 hover:text-red-800">
              Eliminar
            </button>
          </div>

          <button (click)="uploadAndTranscribe()" [disabled]="uploading()"
                  class="w-full px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50">
            {{ uploading() ? (transcribing() ? 'Transcribiendo...' : 'Subiendo...') : 'Subir y transcribir' }}
          </button>
        </div>
      }

      @if (error()) {
        <p class="text-sm text-red-600 mt-2">{{ error() }}</p>
      }
    </div>
  `,
})
export class AudioRecorderComponent {
  patientId = input.required<string>();
  sessionId = input.required<string>();
  transcribed = output<string>();

  recording = signal(false);
  recordingDuration = signal(0);
  audioFile = signal<File | null>(null);
  uploading = signal(false);
  transcribing = signal(false);
  error = signal('');

  private audioService = inject(AudioService);
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private durationInterval: any = null;

  async startRecording(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(stream);
      this.recordedChunks = [];

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.recordedChunks.push(e.data);
      };

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
        const file = new File([blob], `recording-${Date.now()}.webm`, { type: 'audio/webm' });
        this.audioFile.set(file);
        stream.getTracks().forEach((t) => t.stop());
      };

      this.mediaRecorder.start();
      this.recording.set(true);
      this.recordingDuration.set(0);
      this.durationInterval = setInterval(() => {
        this.recordingDuration.update((d) => d + 1);
      }, 1000);
    } catch {
      this.error.set('No se pudo acceder al micrófono');
    }
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.stop();
    }
    this.recording.set(false);
    if (this.durationInterval) {
      clearInterval(this.durationInterval);
      this.durationInterval = null;
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.audioFile.set(input.files[0]);
      this.error.set('');
    }
  }

  removeAudio(): void {
    this.audioFile.set(null);
    this.error.set('');
  }

  uploadAndTranscribe(): void {
    const file = this.audioFile();
    if (!file) return;

    this.uploading.set(true);
    this.error.set('');

    this.audioService.uploadAudio(this.patientId(), this.sessionId(), file).pipe(
      switchMap(() => {
        this.transcribing.set(true);
        return this.audioService.transcribe(this.patientId(), this.sessionId());
      })
    ).subscribe({
      next: (res) => {
        this.uploading.set(false);
        this.transcribing.set(false);
        this.transcribed.emit(res.data.transcription);
      },
      error: () => {
        this.uploading.set(false);
        this.transcribing.set(false);
        this.error.set('Error al procesar el audio. Intente nuevamente.');
      },
    });
  }
}
