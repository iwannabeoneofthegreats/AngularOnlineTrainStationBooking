import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment.auth';
import { Observable } from 'rxjs';
import { DeleteProfileResponse, LoginRequest, LoginResponse, RegisterRequest, RegisterResponse, ResendEmailResponse, VerificationRequest, VerificationResponse } from '../models/auth.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {

  private http = inject(HttpClient)
  private base_url = environment.apiUrl

  register(body: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.base_url}/register`,
      body
    )
  }

  verifyEmail(body: VerificationRequest): Observable<VerificationResponse> {
    return this.http.put<VerificationResponse>(`${this.base_url}/verify-email`,
      body
    )
  }

  resendVerifyEmail(email: string): Observable<ResendEmailResponse> {
    return this.http.post<ResendEmailResponse>(`${this.base_url}/resend-email-verification/${encodeURIComponent(email)}`,
  {}
  )
  }

  signIn(body: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.base_url}/login`,
      body
    )
  }

  deleteProfile(): Observable<DeleteProfileResponse> {
    return this.http.delete<DeleteProfileResponse>(`${this.base_url}/delete-profile`)
  }



}
