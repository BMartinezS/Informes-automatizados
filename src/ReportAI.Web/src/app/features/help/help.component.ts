import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, SlicePipe } from '@angular/common';
import { SupportService, SupportTicketDto } from '../../core/services/support.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [FormsModule, DatePipe, SlicePipe, StatusBadgeComponent],
  template: `
    <div class="p-8">
      <h1 class="text-2xl font-bold text-gray-900 mb-6">Centro de ayuda</h1>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Quick guides -->
        <div class="lg:col-span-2 space-y-6">
          <div class="bg-white rounded-lg shadow p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">Guías rápidas</h2>
            <div class="space-y-3">
              @for (guide of guides; track guide.title) {
                <div class="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
                     (click)="toggleGuide(guide.title)">
                  <div class="flex-shrink-0 w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                    <svg class="w-4 h-4 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                  </div>
                  <div class="flex-1">
                    <p class="text-sm font-medium text-gray-900">{{ guide.title }}</p>
                    <p class="text-xs text-gray-500">{{ guide.duration }}</p>
                    @if (expandedGuide() === guide.title) {
                      <p class="text-sm text-gray-600 mt-2">{{ guide.content }}</p>
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- My tickets -->
          <div class="bg-white rounded-lg shadow p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">Mis tickets de soporte</h2>
            @if (tickets().length === 0) {
              <p class="text-sm text-gray-500">No hay tickets de soporte.</p>
            } @else {
              <div class="space-y-2">
                @for (ticket of tickets(); track ticket.id) {
                  <div class="flex items-center justify-between p-3 rounded-lg border border-gray-200">
                    <div>
                      <p class="text-sm font-medium text-gray-900">#{{ ticket.ticketNumber }} - {{ ticket.description | slice:0:60 }}{{ ticket.description.length > 60 ? '...' : '' }}</p>
                      <p class="text-xs text-gray-500">{{ ticket.createdAt | date:'dd/MM/yyyy' }}</p>
                    </div>
                    <app-status-badge [status]="ticket.status" />
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Support form -->
        <div class="bg-white rounded-lg shadow p-6 h-fit">
          <h2 class="text-lg font-semibold text-gray-900 mb-4">Contactar soporte</h2>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
              <select [(ngModel)]="ticketCategory"
                      class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500">
                <option value="bug">Error / Bug</option>
                <option value="question">Pregunta</option>
                <option value="feature_request">Solicitud de función</option>
                <option value="other">Otro</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea [(ngModel)]="ticketDescription" rows="4" placeholder="Describe tu problema o consulta..."
                        class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500">
              </textarea>
            </div>
            <button (click)="submitTicket()" [disabled]="submitting() || !ticketDescription.trim()"
                    class="w-full px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50">
              {{ submitting() ? 'Enviando...' : 'Enviar ticket' }}
            </button>
            @if (submitted()) {
              <p class="text-sm text-green-600">Ticket enviado exitosamente.</p>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class HelpComponent {
  tickets = signal<SupportTicketDto[]>([]);
  expandedGuide = signal<string | null>(null);
  ticketCategory = 'question';
  ticketDescription = '';
  submitting = signal(false);
  submitted = signal(false);

  guides = [
    { title: 'Cómo ingresar notas de sesión', duration: '2 min', content: 'Navega a un paciente, selecciona la pestaña de sesiones y haz clic en "Nueva sesión". Puedes ingresar notas en texto libre, grabar audio o usar formularios estructurados.' },
    { title: 'Cómo generar un informe', duration: '3 min', content: 'Después de completar una sesión, crea un informe desde la sección de informes. Selecciona la plantilla adecuada y haz clic en "Generar". El proceso toma entre 15 y 45 segundos.' },
    { title: 'Cómo usar el dictado por audio', duration: '2 min', content: 'En la pantalla de sesión, selecciona la pestaña de Audio. Puedes grabar directamente desde el navegador o subir un archivo de audio. La transcripción se procesa automáticamente.' },
    { title: 'Cómo editar y confirmar secciones', duration: '2 min', content: 'En la vista previa del informe, cada sección tiene botones de "Editar" y "Confirmar". Edita el texto generado según sea necesario y confirma cada sección cuando esté lista.' },
    { title: 'Cómo exportar informes', duration: '1 min', content: 'Una vez confirmadas todas las secciones, usa el botón "Exportar DOCX" para descargar el informe en formato Word con el formato institucional.' },
  ];

  constructor(private supportService: SupportService) {
    this.loadTickets();
  }

  toggleGuide(title: string): void {
    this.expandedGuide.set(this.expandedGuide() === title ? null : title);
  }

  loadTickets(): void {
    this.supportService.getTickets(1, 10).subscribe({
      next: (res) => this.tickets.set(res.data),
    });
  }

  submitTicket(): void {
    this.submitting.set(true);
    this.submitted.set(false);

    this.supportService.createTicket({
      category: this.ticketCategory,
      description: this.ticketDescription,
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submitted.set(true);
        this.ticketDescription = '';
        this.loadTickets();
      },
      error: () => {
        this.submitting.set(false);
      },
    });
  }
}
