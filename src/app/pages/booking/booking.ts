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
  Booking as BookingModel
} from '../../models/trains.model';
import { MainService } from '../../services/main-service';
import { Navbar } from '../navbar/navbar';
import { getApiErrorMessage } from '../../services/api-error-message';

@Component({
  selector: 'app-booking',
  imports: [CurrencyPipe, Navbar, RouterLink],
  templateUrl: './booking.html',
  styleUrl: './booking.scss',
})
export class Booking implements OnInit {
  private readonly service = inject(MainService);
  private readonly route = inject(ActivatedRoute);

  bookedSeatIds = signal<number[]>([]);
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
  myBookings = signal<BookingModel[]>([]);
  isBookingsLoading = signal(false);
  myBookingsErrorMessage = signal('');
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

    this.loadMyBookings()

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
            getApiErrorMessage(
              err,
              'We could not load this journey. Return to the train schedules and try again.',
              {
                0: 'Could not reach the server. Check your internet connection and try again.',
                401: 'Your session has expired. Sign in again to continue booking.',
                404: 'This train or journey could not be found. Return to the schedules and choose another.',
              },
            ),
          );
        },
      });
  }

  loadMyBookings(): void {
    this.myBookingsErrorMessage.set('');
    this.isBookingsLoading.set(true);

    this.service
      .getBookings(100, 1)
      .pipe(finalize(() => this.isBookingsLoading.set(false)))
      .subscribe({
        next: (res) => {
          this.myBookings.set(res.data.items);
          this.updateBookedSeats();
        },
        error: (err) => {
          this.myBookingsErrorMessage.set(
            getApiErrorMessage(
              err,
              'We could not check your existing bookings. The server will still verify seat availability when you confirm.',
              {
                0: 'Could not reach the server to check your existing bookings. Check your connection and try again.',
                401: 'Sign in again to check your existing bookings.',
              },
            ),
          );
          console.error('Failed to load your bookings:', err);
        },
      });
  }

  updateBookedSeats(): void {
  const bookedIds = this.myBookings()
    .filter(
      (booking) =>
        booking.scheduleId === this.scheduleId() &&
        booking.travelDate.slice(0, 10) === this.travelDate() &&
        booking.coachNumber === this.selectedCoach()?.number,
    )
    .map((booking) => booking.seatId);

  this.bookedSeatIds.set(bookedIds);

  this.seatId.update((selected) =>
    selected.filter((id) => !bookedIds.includes(id)),
  );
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
    this.bookedSeatIds.set([])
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
        next: (res) => {
          this.seats.set(res.data)
          this.updateBookedSeats();
        },

        error: (err) => {
          this.seatErrorMessage.set(
            getApiErrorMessage(
              err,
              'We could not load the seats for this coach. Try again or choose a different coach.',
              {
                0: 'Could not reach the server. Check your connection and try loading the seats again.',
                404: 'This coach or its seat map is no longer available. Choose a different coach.',
              },
            ),
          );
          console.error('Failed to load seats:', err);
        },
      });
  }

  isSeatBooked(id: number): boolean {
    return this.bookedSeatIds().includes(id);
  }

  toggleSeat(id: number): void {

    if (this.isSeatBooked(id)) {
      return;
    }
    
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
      this.seatId.set([]);
      this.updateBookedSeats();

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

          this.bookedSeatIds.update((booked) => [
            ...new Set([...booked, ...this.seatId()]),
          ]);

          this.seatId.set([]);
        },
        error: (err) => {
          this.bookingErrorMessage.set(
            getApiErrorMessage(
              err,
              'We could not confirm your booking. Check your selection and try again.',
              {
                0: 'Could not reach the server. Check your connection before trying again.',
                400: 'The travel date or seat selection is invalid. Review your choices and try again.',
                401: 'Your session has expired. Sign in again before confirming your booking.',
                404: 'This journey or one of the selected seats is no longer available. Choose another option.',
                409: 'One or more selected seats have just been booked. Refresh the seat map and choose again.',
                422: 'Your booking details do not meet the requirements. Review your selections and try again.',
              },
            ),
          );
          console.error('Booking failed:', err);
        },
      });
    }
}
