import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { BookingRequest, BookingResponse, BookingsResponse, DeleteBookingResponse, EditBookingRequest, EditBookingResponse, ScheduleResponse, SeatsApiResponse, TrainApiResponse, TrainDetailsApiResponse } from '../models/trains.model';
import { environment } from '../../environments/environment.development';
import { Observable } from 'rxjs';
import { ForgotPasswordResponse, ResetPasswordRequest, ResetPasswordResponse } from '../models/auth.model';

@Injectable({
  providedIn: 'root',
})
export class MainService {

  private readonly http = inject(HttpClient)
  private base_url = environment.apiUrl
  isLoading = signal('')
  hasError = signal(false)

  getTrains(Take: number, Page: number = 1): Observable<TrainApiResponse> {
    return this.http.get<TrainApiResponse>(`${this.base_url}/trains?Take=${Take}&Page=${Page}`)
  }

  getSchedules(id: number): Observable<ScheduleResponse> {
    return this.http.get<ScheduleResponse>(`${this.base_url}/trains/${id}`)
  }

  getTrainDetails(id: number): Observable<TrainDetailsApiResponse> {
    return this.http.get<TrainDetailsApiResponse>(`${this.base_url}/trains/${id}`)
  }

  filterTrains(origin: string, destination: string, Take: number = 5, Page: number = 1): Observable<TrainApiResponse> {
    return this.http.get<TrainApiResponse>(`${this.base_url}/trains/filter`,
      {
        params: {
          origin,
          destination,
          Take,
          Page
        }
      }
    )
  }

  searchTrains(query: string, Take: number = 5, Page: number = 1): Observable<TrainApiResponse> {
    return this.http.get<TrainApiResponse>(`${this.base_url}/trains/search`,
      {
        params: {
          query,
          Take,
          Page
        }
      }
    )
  }

  postBooking(body: BookingRequest): Observable<BookingResponse> {
    return this.http.post<BookingResponse>(`${this.base_url}/bookings`,
      body
    )
  }

  getSeats(coachId: number): Observable<SeatsApiResponse> {
    return this.http.get<SeatsApiResponse>(`${this.base_url}/seats/coach/${coachId}`)
  }

  getBookings(Take: number = 5, Page: number = 1): Observable<BookingsResponse> {
    return this.http.get<BookingsResponse>(`${this.base_url}/bookings/?Take=${Take}&Page=${Page}`)
  }

  editBooking(id: number, body: EditBookingRequest): Observable<EditBookingResponse> {
    return this.http.put<EditBookingResponse>(`${this.base_url}/bookings/${id}`,
      body
    )
  }

  deleteBookings(id: number): Observable<DeleteBookingResponse> {
    return this.http.delete<DeleteBookingResponse>(`${this.base_url}/bookings/${id}`)
  }

  forgotPassword(email: string): Observable<ForgotPasswordResponse> {
    return this.http.post<ForgotPasswordResponse>(`${this.base_url}/auth/forget-password/${encodeURIComponent(email)}`,
      {}
    );
  }

  resetPassword(body: ResetPasswordRequest): Observable<ResetPasswordResponse> {
    return this.http.put<ResetPasswordResponse>(`${this.base_url}/auth/reset-password`,
      body
    )
  }


}
