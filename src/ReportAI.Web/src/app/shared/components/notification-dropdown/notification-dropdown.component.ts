import { Component, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { NotificationService, NotificationDto } from '../../../core/services/notification.service';

@Component({
  selector: 'app-notification-dropdown',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="relative">
      <button (click)="toggleDropdown()" class="relative p-2 text-gray-400 hover:text-gray-600">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
        </svg>
        @if (notificationService.unreadCount() > 0) {
          <span class="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold text-white bg-red-500 rounded-full">
            {{ notificationService.unreadCount() > 9 ? '9+' : notificationService.unreadCount() }}
          </span>
        }
      </button>

      @if (isOpen()) {
        <div class="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg ring-1 ring-black ring-opacity-5 z-50">
          <div class="flex items-center justify-between px-4 py-3 border-b">
            <h3 class="text-sm font-semibold text-gray-900">Notificaciones</h3>
            @if (notificationService.unreadCount() > 0) {
              <button (click)="markAllRead()" class="text-xs text-primary-600 hover:text-primary-800">
                Marcar todas como leídas
              </button>
            }
          </div>

          <div class="max-h-80 overflow-y-auto">
            @if (notifications().length === 0) {
              <div class="px-4 py-6 text-center text-sm text-gray-500">
                No hay notificaciones
              </div>
            } @else {
              @for (notif of notifications(); track notif.id) {
                <div class="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                     [class.bg-blue-50]="!notif.read"
                     (click)="markRead(notif)">
                  <p class="text-sm font-medium text-gray-900" [class.font-semibold]="!notif.read">
                    {{ notif.title }}
                  </p>
                  @if (notif.body) {
                    <p class="text-xs text-gray-500 mt-0.5 line-clamp-2">{{ notif.body }}</p>
                  }
                  <p class="text-xs text-gray-400 mt-1">{{ notif.createdAt | date:'dd/MM HH:mm' }}</p>
                </div>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class NotificationDropdownComponent implements OnInit {
  notifications = signal<NotificationDto[]>([]);
  isOpen = signal(false);

  constructor(public notificationService: NotificationService) {}

  ngOnInit(): void {
    this.notificationService.getUnreadCount();
  }

  toggleDropdown(): void {
    const open = !this.isOpen();
    this.isOpen.set(open);
    if (open) {
      this.loadNotifications();
    }
  }

  loadNotifications(): void {
    this.notificationService.getNotifications(1, 10).subscribe({
      next: (res) => this.notifications.set(res.data),
    });
  }

  markRead(notif: NotificationDto): void {
    if (!notif.read) {
      this.notificationService.markAsRead(notif.id).subscribe({
        next: () => {
          notif.read = true;
          this.notificationService.getUnreadCount();
        },
      });
    }
  }

  markAllRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.update((list) => list.map((n) => ({ ...n, read: true })));
        this.notificationService.getUnreadCount();
      },
    });
  }
}
