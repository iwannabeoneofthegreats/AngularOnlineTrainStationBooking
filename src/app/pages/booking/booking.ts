import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  BookingRequest,
  Coach,
  Schedule,
  Seat,
  TrainDetails as TrainDetailsModel,
} from '../../models/trains.model';
import { MainService } from '../../services/main-service';
import { Navbar } from '../navbar/navbar';

@Component({
  selector: 'app-booking',
  imports: [CurrencyPipe, Navbar, RouterLink],
  templateUrl: './booking.html',
  styleUrl: './booking.scss',
})
export class Booking implements OnInit {
  private readonly service = inject(MainService);
  private readonly route = inject(ActivatedRoute);

  trainDetails = signal<TrainDetailsModel | null>(null);
  selectedSchedule = signal<Schedule | null>(null);
  selectedCoach = signal<Coach | null>(null);
  isLoading = signal(true);
  isSeatsLoading = signal(false);
  isBooking = signal(false);
  hasError = signal(false);
  errorMessage = signal('');
  seatErrorMessage = signal('');
  bookingErrorMessage = signal('');
  bookingSucceeded = signal(false);
  bookingReference = signal<number | null>(null);
  bookingAttempted = signal(false);
  scheduleId = signal(0);
  seatId = signal<number[]>([]);
  travelDate = signal('');
  seats = signal<Seat[]>([]);
  selectedCoachId = signal<number | null>(null);
  selectedSeats = computed(() =>
    this.seats().filter((seat) => this.seatId().includes(seat.id)),
  );
  totalPrice = computed(
    () => (this.selectedCoach()?.price ?? 0) * this.selectedSeats().length,
  );

  ngOnInit(): void {
    const trainId = Number(this.route.snapshot.paramMap.get('trainId'));
    const scheduleId = Number(this.route.snapshot.paramMap.get('scheduleId'));

    if (!Number.isInteger(trainId) || trainId <= 0 || !Number.isInteger(scheduleId) || scheduleId <= 0) {
      this.hasError.set(true);
      this.errorMessage.set('This booking link is invalid. Return to the train schedules and try again.');
      this.isLoading.set(false);
      return;
    }

    this.scheduleId.set(scheduleId);
    this.service
      .getTrainDetails(trainId)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (res) => {
          const schedule = res.data?.schedules.find((item) => item.id === scheduleId);
          if (!res.data || !schedule) {
            this.hasError.set(true);
            this.errorMessage.set('This journey could not be found. Return to the train schedules and try again.');
            return;
          }

          this.trainDetails.set(res.data);
          this.selectedSchedule.set(schedule);
        },
        error: (err) => {
          this.hasError.set(true);
          this.errorMessage.set(
            err.status === 0
              ? 'Unable to connect to the server. Check your internet connection.'
              : err.status === 404
                ? 'This train or journey could not be found.'
                : `Failed to load booking details. Error: ${err.status}`,
          );
        },
      });
  }

  formatDeparture(value: string): string {
    const departure = new Date(value);
    if (Number.isNaN(departure.getTime())) {
      return value;
    }

    return departure.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  getSeats(coach: Coach): void {
    this.selectedCoachId.set(coach.id);
    this.selectedCoach.set(coach);
    this.seats.set([]);
    this.seatId.set([]);
    this.seatErrorMessage.set('');
    this.bookingErrorMessage.set('');
    this.bookingSucceeded.set(false);
    this.bookingReference.set(null);
    this.isSeatsLoading.set(true);

    this.service
      .getSeats(coach.id)
      .pipe(finalize(() => this.isSeatsLoading.set(false)))
      .subscribe({
        next: (res) => this.seats.set(res.data),
        error: (err) => {
          this.seatErrorMessage.set(
            err.status === 0
              ? 'Unable to connect to the server. Try loading seats again.'
              : 'Unable to load seats for this coach. Please try again.',
          );
          console.error('Failed to load seats:', err);
        },
      });
  }

  toggleSeat(id: number): void {
    if (!this.seats().some((seat) => seat.id === id)) {
      return;
    }

    if (this.seatId().includes(id)) {
      this.seatId.update((selected) => selected.filter((seatId) => seatId !== id));
    } else {
      this.seatId.update((selected) => [...selected, id]);
    }

    this.bookingErrorMessage.set('');
    this.bookingSucceeded.set(false);
    this.bookingReference.set(null);
  }

  setTravelDate(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) {
      this.travelDate.set(input.value);
      this.bookingErrorMessage.set('');
      this.bookingSucceeded.set(false);
      this.bookingReference.set(null);
    }
  }

  postBooking(): void {
    this.bookingAttempted.set(true);
    if (this.isBooking()) {
      return;
    }

    if (!this.travelDate() || this.seatId().length === 0) {
      this.bookingErrorMessage.set('Choose a travel date and at least one seat to continue.');
      return;
    }

    const body: BookingRequest = {
      scheduleId: this.scheduleId(),
      seatId: this.seatId(),
      travelDate: this.travelDate(),
    };

    this.bookingErrorMessage.set('');
    this.bookingSucceeded.set(false);
    this.isBooking.set(true);

    this.service
      .postBooking(body)
      .pipe(finalize(() => this.isBooking.set(false)))
      .subscribe({
        next: (res) => {
          this.bookingReference.set(res.data);
          this.bookingSucceeded.set(true);
        },
        error: (err) => {
          this.bookingErrorMessage.set(
            err.status === 0
              ? 'Unable to connect to the server. Check your connection and try again.'
              : err.status === 401
                ? 'Please sign in again before confirming your booking.'
                : `Booking failed. Error: ${err.status}`,
          );
          console.error('Booking failed:', err);
        },
      });
  }
}
