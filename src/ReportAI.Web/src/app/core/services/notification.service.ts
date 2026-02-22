import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from './patient.service';

export interface NotificationDto {
  id: string;
  type: string;
  title: string;
  body: string | null;
  entityType: string | null;
  entityId: string | null;
  channel: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly apiUrl = `${environment.apiUrl}/notifications`;
  unreadCount = signal(0);

  constructor(private http: HttpClient) {}

  getNotifications(page = 1, pageSize = 20, unreadOnly?: boolean): Observable<PagedResponse<NotificationDto>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    if (unreadOnly !== undefined) params = params.set('unreadOnly', unreadOnly.toString());
    return this.http.get<PagedResponse<NotificationDto>>(this.apiUrl, { params });
  }

  getUnreadCount(): void {
    this.http.get<ApiResponse<number>>(`${this.apiUrl}/unread-count`).subscribe({
      next: (res) => this.unreadCount.set(res.data),
    });
  }

  markAsRead(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/read`, {});
  }

  markAllAsRead(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/read-all`, {});
  }
}
