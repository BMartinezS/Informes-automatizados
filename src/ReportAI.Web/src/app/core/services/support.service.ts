import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResponse } from './patient.service';

export interface SupportTicketDto {
  id: string;
  ticketNumber: number;
  category: string;
  description: string;
  contextMetadata: Record<string, any> | null;
  status: string;
  resolutionNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface CreateSupportTicketDto {
  category: string;
  description: string;
  contextMetadata?: Record<string, any>;
}

@Injectable({ providedIn: 'root' })
export class SupportService {
  private readonly apiUrl = `${environment.apiUrl}/support`;

  constructor(private http: HttpClient) {}

  getTickets(page = 1, pageSize = 20, status?: string): Observable<PagedResponse<SupportTicketDto>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    if (status) params = params.set('status', status);
    return this.http.get<PagedResponse<SupportTicketDto>>(`${this.apiUrl}/tickets`, { params });
  }

  createTicket(dto: CreateSupportTicketDto): Observable<ApiResponse<SupportTicketDto>> {
    return this.http.post<ApiResponse<SupportTicketDto>>(`${this.apiUrl}/tickets`, dto);
  }
}
