import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './patient.service';

export interface AdminStats {
  totalPatients: number;
  activePatients: number;
  totalReports: number;
  reportsThisMonth: number;
  totalProfessionals: number;
  totalSessions: number;
}

export interface ProfessionalInfo {
  id: string;
  email: string;
  name: string;
  specialty: string;
  role: string;
  active: boolean;
  createdAt: string;
  reportsCount: number;
  patientsCount: number;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly apiUrl = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  getStats(): Observable<ApiResponse<AdminStats>> {
    return this.http.get<ApiResponse<AdminStats>>(`${this.apiUrl}/stats`);
  }

  getProfessionals(): Observable<ApiResponse<ProfessionalInfo[]>> {
    return this.http.get<ApiResponse<ProfessionalInfo[]>>(`${this.apiUrl}/professionals`);
  }
}
