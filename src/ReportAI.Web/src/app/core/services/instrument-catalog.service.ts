import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './patient.service';

export interface InstrumentListItem {
  id: string;
  name: string;
  category: string;
  specialtyTags: string[];
  description: string | null;
  active: boolean;
}

export interface InstrumentSchema {
  subscales: InstrumentSubscale[];
  scoringMethod: string | null;
  ageRange: string | null;
  administrationTime: string | null;
}

export interface InstrumentSubscale {
  name: string;
  key: string;
  description: string | null;
  scoreRange: { min: number; max: number } | null;
  percentileRanges: PercentileRange[] | null;
}

export interface PercentileRange {
  label: string;
  min: number;
  max: number;
  interpretation: string;
}

export interface InstrumentDetail {
  id: string;
  name: string;
  category: string;
  specialtyTags: string[];
  description: string | null;
  schema: InstrumentSchema | null;
  normativeData: any | null;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class InstrumentCatalogService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getInstruments(specialty?: string): Observable<ApiResponse<InstrumentListItem[]>> {
    let params = new HttpParams();
    if (specialty) {
      params = params.set('specialty', specialty);
    }
    return this.http.get<ApiResponse<InstrumentListItem[]>>(
      `${this.apiUrl}/instruments`,
      { params }
    );
  }

  getInstrumentDetail(instrumentId: string): Observable<ApiResponse<InstrumentDetail>> {
    return this.http.get<ApiResponse<InstrumentDetail>>(
      `${this.apiUrl}/instruments/${instrumentId}`
    );
  }
}
