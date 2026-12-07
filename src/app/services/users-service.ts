import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { ChangePasswordRequest, ForgotPasswordResponse, ResetPasswordRequest, ResetPasswordResponse, User, UserProfileResponse, UserRequest, UserUpdateResponse } from '../models/auth.model';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class UsersService {

  private base_url = environment.usersUrl
  private http = inject(HttpClient)

  profile = signal<User | null>(null)

  getUsersMe(): Observable<UserProfileResponse> {
    return this.http.get<UserProfileResponse>(`${this.base_url}/me`)
  }

  changeUserInformation(body: UserRequest): Observable<UserUpdateResponse> {
    return this.http.put<UserUpdateResponse>(`${this.base_url}`,
      body
    )
  }

  refreshProfile() {
    this.getUsersMe().subscribe({
      next: (res) => {
        this.profile.set(res.data);
      },
      error: (err) => {
        console.error('Failed to refresh profile:', err);
      }
    });
  } 

  loadProfile() {
    return this.getUsersMe()
  }

  changePassword(body: ChangePasswordRequest): Observable<UserUpdateResponse> {
    return this.http.put<UserUpdateResponse>(`${this.base_url}/change-password`,
      body
    )
  }


}
