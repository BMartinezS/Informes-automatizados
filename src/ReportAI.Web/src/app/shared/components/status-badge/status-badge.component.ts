import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span [class]="badgeClass()">{{ label() }}</span>
  `,
})
export class StatusBadgeComponent {
  status = input.required<string>();

  label = computed(() => {
    const labels: Record<string, string> = {
      active: 'Activo',
      discharged: 'Alta',
      on_hold: 'En pausa',
      draft: 'Borrador',
      review: 'Revisión',
      confirmed: 'Confirmado',
      exported: 'Exportado',
      open: 'Abierto',
      in_progress: 'En progreso',
      resolved: 'Resuelto',
      closed: 'Cerrado',
    };
    return labels[this.status()] || this.status();
  });

  badgeClass = computed(() => {
    const base = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
    const colors: Record<string, string> = {
      active: 'bg-green-100 text-green-800',
      discharged: 'bg-gray-100 text-gray-800',
      on_hold: 'bg-yellow-100 text-yellow-800',
      draft: 'bg-blue-100 text-blue-800',
      review: 'bg-purple-100 text-purple-800',
      confirmed: 'bg-green-100 text-green-800',
      exported: 'bg-indigo-100 text-indigo-800',
      open: 'bg-blue-100 text-blue-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800',
    };
    return `${base} ${colors[this.status()] || 'bg-gray-100 text-gray-800'}`;
  });
}
