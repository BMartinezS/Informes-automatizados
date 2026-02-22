import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PatientListDto {
  id: string;
  code: string;
  initials: string | null;
  name: string | null;
  diagnosisPrimary: string | null;
  status: string;
  intakeDate: string | null;
  createdAt: string;
}

export interface PatientDetailDto {
  id: string;
  code: string;
  initials: string | null;
  name: string | null;
  rut: string | null;
  birthDate: string | null;
  diagnosisPrimary: string | null;
  diagnosisSecondary: string | null;
  referralSource: string | null;
  intakeDate: string | null;
  status: string;
  dischargedAt: string | null;
  dischargeReason: string | null;
  contextNotes: string | null;
  createdAt: string;
}

export interface CreatePatientDto {
  name?: string;
  rut?: string;
  initials?: string;
  birthDate?: string;
  diagnosisPrimary?: string;
  diagnosisSecondary?: string;
  referralSource?: string;
  intakeDate?: string;
  contextNotes?: string;
}

export interface PagedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiResponse<T> {
  data: T;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly apiUrl = `${environment.apiUrl}/patients`;

  constructor(private http: HttpClient) {}

  getPatients(
    page = 1,
    pageSize = 20,
    search?: string,
    status?: string,
    diagnosis?: string
  ): Observable<PagedResponse<PatientListDto>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    if (search) params = params.set('search', search);
    if (status) params = params.set('status', status);
    if (diagnosis) params = params.set('diagnosis', diagnosis);

    return this.http.get<PagedResponse<PatientListDto>>(this.apiUrl, { params });
  }

  getPatient(id: string): Observable<ApiResponse<PatientDetailDto>> {
    return this.http.get<ApiResponse<PatientDetailDto>>(`${this.apiUrl}/${id}`);
  }

  createPatient(dto: CreatePatientDto): Observable<ApiResponse<PatientDetailDto>> {
    return this.http.post<ApiResponse<PatientDetailDto>>(this.apiUrl, dto);
  }

  updatePatient(id: string, dto: Partial<CreatePatientDto>): Observable<ApiResponse<PatientDetailDto>> {
    return this.http.put<ApiResponse<PatientDetailDto>>(`${this.apiUrl}/${id}`, dto);
  }

  deletePatient(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
