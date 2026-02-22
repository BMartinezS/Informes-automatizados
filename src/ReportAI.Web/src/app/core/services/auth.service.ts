import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LoginRequest {
  email: string;
  password: string;
  tenantId: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  specialty: string;
  tenantId: string;
  rut?: string;
  licenseNumber?: string;
}

export interface ProfessionalDto {
  id: string;
  name: string;
  email: string;
  specialty: string;
  role: string;
  tenantId: string;
  onboardingCompleted: boolean;
}

export interface LoginResponse {
  data: {
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
    professional: ProfessionalDto;
  };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  accessToken = signal<string | null>(localStorage.getItem('access_token'));
  refreshTokenValue = signal<string | null>(localStorage.getItem('refresh_token'));
  currentUser = signal<ProfessionalDto | null>(
    JSON.parse(localStorage.getItem('current_user') || 'null')
  );

  isAuthenticated = computed(() => !!this.accessToken());
  tenantId = computed(() => this.currentUser()?.tenantId || null);

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, request).pipe(
      tap((response) => this.handleAuthResponse(response))
    );
  }

  register(request: RegisterRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/register`, request).pipe(
      tap((response) => this.handleAuthResponse(response))
    );
  }

  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('current_user');
    this.accessToken.set(null);
    this.refreshTokenValue.set(null);
    this.currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }

  refreshToken(): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/refresh-token`, {
        refreshToken: this.refreshTokenValue(),
        tenantId: this.tenantId(),
      })
      .pipe(tap((response) => this.handleAuthResponse(response)));
  }

  private handleAuthResponse(response: LoginResponse): void {
    const { accessToken, refreshToken, professional } = response.data;
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
    localStorage.setItem('current_user', JSON.stringify(professional));
    this.accessToken.set(accessToken);
    this.refreshTokenValue.set(refreshToken);
    this.currentUser.set(professional);
  }
}
