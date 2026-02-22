import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    <div class="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6">
      <div class="text-sm text-gray-700">
        Mostrando {{ startItem() }} a {{ endItem() }} de {{ total() }} resultados
      </div>
      <div class="flex gap-2">
        <button (click)="onPageChange(page() - 1)" [disabled]="page() <= 1"
                class="px-3 py-1 text-sm border rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
          Anterior
        </button>
        <button (click)="onPageChange(page() + 1)" [disabled]="page() * pageSize() >= total()"
                class="px-3 py-1 text-sm border rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
          Siguiente
        </button>
      </div>
    </div>
  `,
})
export class PaginationComponent {
  page = input.required<number>();
  pageSize = input.required<number>();
  total = input.required<number>();
  pageChange = output<number>();

  startItem() {
    return Math.min((this.page() - 1) * this.pageSize() + 1, this.total());
  }

  endItem() {
    return Math.min(this.page() * this.pageSize(), this.total());
  }

  onPageChange(newPage: number): void {
    this.pageChange.emit(newPage);
  }
}
