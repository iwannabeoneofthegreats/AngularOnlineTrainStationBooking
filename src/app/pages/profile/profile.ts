import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth-service';
import { UsersService } from '../../services/users-service';
import { ChangePasswordRequest, UserRequest } from '../../models/auth.model';
import { Booking, Booking as BookingModel, EditBookingRequest } from '../../models/trains.model';
import { MainService } from '../../services/main-service';
import { TokenService } from '../../services/token-service';
import { Navbar } from '../navbar/navbar';
import { getApiErrorMessage } from '../../services/api-error-message';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import IntlTelInput from '@intl-tel-input/angular';

function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const { newPassword, confirmPassword } = control.value as {
    newPassword: string;
    confirmPassword: string;
  };

  return newPassword === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-profile',
  imports: [RouterLink, FormsModule, ReactiveFormsModule, CurrencyPipe, Navbar, IntlTelInput],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile implements OnInit {
  private usersService = inject(UsersService);
  private mainService = inject(MainService);
  private authService = inject(AuthService);
  private tokenService = inject(TokenService);
  private router = inject(Router);
  loadUtils = () => import('intl-tel-input/utils');

  profile = this.usersService.profile;
  profileErrorMessage = signal('');
  activeSection = signal<'profile' | 'bookings' | 'settings'>('profile');
  isEditing = signal(false)
  isUpdatingProfile = signal(false);
  profileUpdateErrorMessage = signal('');
  profileFieldErrors = signal<Record<string, string>>({});
  isLoading = signal(true);
  bookings = signal<BookingModel[]>([]);
  isBookingsLoading = signal(false);
  bookingsLoaded = signal(false);
  bookingsErrorMessage = signal('');
  bookingsCurrentPage = signal(0);
  bookingsHasMore = signal(false);
  bookingsTotalCount = signal(0);
  confirmingBookingDeletionId = signal<number | null>(null);
  deletingBookingId = signal<number | null>(null);
  deleteBookingErrorMessage = signal('');
  today = new Date().toLocaleDateString('en-CA');
  editingBookingId = signal<number | null>(null);
  editingTravelDate = signal('');
  successMessage = signal(false);
  isToastLeaving = signal(false);
  

  firstName = signal('');
  lastName = signal('');
  email = signal('');
  phoneNumber = signal('');
  address = signal('');
  pictureUrl = signal('');
  dateOfBirth = signal('');
  passwordForm = new FormGroup(
    {
      currentPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      newPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: passwordsMatch },
  );
  isChangingPassword = signal(false);
  passwordChangeMessage = signal('');
  passwordChangeSucceeded = signal(false);
  isConfirmingProfileDeletion = signal(false);
  isDeletingProfile = signal(false);
  deleteProfileErrorMessage = signal('');

  signOut(): void {
    this.tokenService.removeTokens();
    this.usersService.profile.set(null);

    void this.router.navigate(['/'], {
      replaceUrl: true,
      state: { successMessage: 'You have successfully signed out.' }
    });
  }

  selectSection(section: 'profile' | 'bookings' | 'settings'): void {
    this.activeSection.set(section);
    if (section === 'bookings' && !this.bookingsLoaded() && !this.isBookingsLoading()) {
      this.loadBookings();
    }
  }

  loadBookings(page = 1): void {
    if (this.isBookingsLoading()) return;

    this.bookingsErrorMessage.set('');
    this.isBookingsLoading.set(true);
    this.mainService.getBookings(5, page).subscribe({
      next: (res) => {
        this.bookings.update((current) =>
          page === 1 ? res.data.items : [...current, ...res.data.items],
        );
        this.bookingsCurrentPage.set(res.data.currentPage);
        this.bookingsHasMore.set(res.data.hasMore);
        this.bookingsTotalCount.set(res.data.totalCount);
        this.bookingsLoaded.set(true);
        this.isBookingsLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load bookings:', err);
        this.bookingsErrorMessage.set(
          getApiErrorMessage(
            err,
            'We could not load your bookings. Try again in a moment.',
            {
              0: 'Could not reach the server. Check your internet connection and try again.',
              401: 'Your session has expired. Sign in again to view your bookings.',
              403: 'Your account does not have permission to view these bookings.',
            },
          ),
        );
        this.isBookingsLoading.set(false);
      },
    });
  }

  loadMoreBookings(): void {
    if (this.bookingsHasMore()) {
      this.loadBookings(this.bookingsCurrentPage() + 1);
    }
  }

  retryBookings(): void {
    this.loadBookings(Math.max(1, this.bookingsCurrentPage() + 1));
  }

  requestBookingDeletion(id: number): void {
    if (this.deletingBookingId() !== null) return;

    this.deleteBookingErrorMessage.set('');
    this.confirmingBookingDeletionId.set(id);
  }

  cancelBookingDeletion(): void {
    if (this.deletingBookingId() !== null) return;

    this.confirmingBookingDeletionId.set(null);
    this.deleteBookingErrorMessage.set('');
  }

  isSavingBookingDate = signal(false);
  editBookingErrorMessage = signal('');

  startEditingBooking(booking: Booking): void {
    if (this.isSavingBookingDate()) return;

    this.editBookingErrorMessage.set('');
    this.editingBookingId.set(booking.id);
    this.editingTravelDate.set(booking.travelDate.slice(0, 10));
  }

  cancelEditingBooking(): void {
    if (this.isSavingBookingDate()) return;

    this.editingBookingId.set(null);
    this.editingTravelDate.set('');
    this.editBookingErrorMessage.set('');
  }

  saveBookingDate(id: number): void {
    if (
      this.editingBookingId() !== id ||
      !this.editingTravelDate() ||
      this.isSavingBookingDate()
    ) {
      return;
    }

    const body: EditBookingRequest = {
      travelDate: new Date(`${this.editingTravelDate()}T12:00:00`).toISOString()
    };

    this.editBookingErrorMessage.set('');
    this.isSavingBookingDate.set(true);

    this.mainService.editBooking(id, body).subscribe({
      next: () => {
        this.bookings.update((current) =>
          current.map((booking) =>
            booking.id === id
              ? { ...booking, travelDate: body.travelDate }
              : booking
          )
        );

        this.isSavingBookingDate.set(false);
        this.cancelEditingBooking();

        this.successMessage.set(true)
        this.isToastLeaving.set(false);

        setTimeout(() => {
          this.isToastLeaving.set(true);

          setTimeout(() => {
            this.successMessage.set(false);
            this.isToastLeaving.set(false);
          }, 450);

        }, 2000);

      },
      error: (err) => {
        console.error('Failed to update booking date:', err);

        this.editBookingErrorMessage.set(
          getApiErrorMessage(
            err,
            'We could not update your travel date. Please try again.',
            {
              0: 'Could not reach the server. Check your internet connection.',
              400: 'The selected travel date is invalid.',
              401: 'Your session has expired. Sign in again.',
              404: 'This booking could not be found.',
            }
          )
        );

        this.isSavingBookingDate.set(false);
      }
    });
  }

  deleteBooking(id: number): void {
    if (this.confirmingBookingDeletionId() !== id || this.deletingBookingId() !== null) return;

    this.deleteBookingErrorMessage.set('');
    this.deletingBookingId.set(id);
    this.mainService.deleteBookings(id).subscribe({
      next: () => {
        this.bookings.update((current) => current.filter((booking) => booking.id !== id));
        this.bookingsTotalCount.update((count) => Math.max(0, count - 1));
        this.confirmingBookingDeletionId.set(null);
        this.deletingBookingId.set(null);
      },
      error: (err) => {
        console.error('Failed to delete booking:', err);
        this.deleteBookingErrorMessage.set(
          getApiErrorMessage(
            err,
            'We could not delete this booking. Try again in a moment.',
            {
              0: 'Could not reach the server. Check your connection and try again.',
              401: 'Your session has expired. Sign in again before deleting this booking.',
              404: 'This booking was not found. It may already have been deleted.',
            },
          ),
        );
        this.deletingBookingId.set(null);
      },
    });
  }

  formatTravelDate(value: string): string {
    const datePart = value.slice(0, 10);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
    if (!match) return value;

    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  formatDeparture(value: string): string {
    const departure = new Date(value);
    if (Number.isNaN(departure.getTime())) return value;

    return departure.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  editProfile() {
    const user = this.profile();

    if (!user) return;

    this.profileUpdateErrorMessage.set('');
    this.profileFieldErrors.set({});
    this.firstName.set(user.firstName);
    this.lastName.set(user.lastName);
    this.email.set(user.email);
    this.phoneNumber.set(user.details.phoneNumber || '');
    this.address.set(user.details.address || '');
    this.pictureUrl.set(user.details.pictureUrl || '');
    this.dateOfBirth.set(user.details.dob || '');

    this.isEditing.set(true);
  }

  validateProfile(): boolean {
    const errors: Record<string, string> = {};

    if (!this.firstName().trim()) {
      errors['firstName'] = 'Please enter your first name.';
    }

    if (!this.lastName().trim()) {
      errors['lastName'] = 'Please enter your last name.';
    }

    if (!this.email().trim()) {
      errors['email'] = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email().trim())) {
      errors['email'] = 'Please enter a valid email address.';
    }

    if (!this.dateOfBirth()) {
      errors['dateOfBirth'] = 'Please enter your date of birth.';
    } else if (this.dateOfBirth() > this.today) {
      errors['dateOfBirth'] = 'Your date of birth cannot be in the future.';
    }

    if (this.pictureUrl().trim()) {
      try {
        const url = new URL(this.pictureUrl().trim());

        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
          errors['pictureUrl'] = 'Please enter a valid image URL.';
        }
      } catch {
        errors['pictureUrl'] = 'Please enter a valid image URL.';
      }
    }

    this.profileFieldErrors.set(errors);

    if (Object.keys(errors).length > 0) {
      if (
        errors['firstName'] ||
        errors['lastName'] ||
        errors['email'] === 'Please enter your email address.'
      ) {
        this.profileUpdateErrorMessage.set(
          'Please fill in all required fields before saving your changes.'
        );
      } else {
        this.profileUpdateErrorMessage.set('');
      }

      return false;
    }

    return true;
  }

  updateProfile() {
  if (this.isUpdatingProfile()) return;

  if (!this.validateProfile()) return;

  const body: UserRequest = {
    firstName: this.firstName().trim(),
    lastName: this.lastName().trim(),
    email: this.email().trim(),
    phoneNumber: this.phoneNumber(),
    address: this.address().trim(),
    pictureUrl: this.pictureUrl().trim(),
    dateOfBirth: this.dateOfBirth() || null
  };

  this.profileUpdateErrorMessage.set('');
  this.isUpdatingProfile.set(true);
  this.usersService.changeUserInformation(body).subscribe({
    next: (res) => {
      console.log('Profile updates successfully', res.data);
      this.isEditing.set(false)
      this.isUpdatingProfile.set(false);
      this.loadProfile();
    },
    error: (err) => {
      console.error('Failed to update profile:', err);
      this.profileUpdateErrorMessage.set(
        getApiErrorMessage(
          err,
          'We could not save your profile. Check your details and try again.',
          {
            0: 'Could not reach the server. Check your internet connection and try again.',
            400: 'Some profile details are missing or invalid. Review the form and try again.',
            401: 'Your session has expired. Sign in again before updating your profile.',
            409: 'That email address is already associated with another account. Use a different address.',
            422: 'One or more profile details are not valid. Review the form and try again.',
          },
        ),
      );
      this.isUpdatingProfile.set(false);
    }
  })
  }

  changePassword() {
    if (this.passwordForm.invalid || this.isChangingPassword()) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const body: ChangePasswordRequest = {
      currentPassword: this.passwordForm.controls.currentPassword.value,
      newPassword: this.passwordForm.controls.newPassword.value,
    };

    this.passwordChangeMessage.set('');
    this.isChangingPassword.set(true);
    this.usersService.changePassword(body).subscribe({
      next: () => {
        this.passwordChangeSucceeded.set(true);
        this.passwordChangeMessage.set('Your password has been changed.');
        this.passwordForm.reset();
        this.isChangingPassword.set(false);
      },
      error: (err) => {
        console.error('Failed to change password:', err);
        this.passwordChangeSucceeded.set(false);
        this.passwordChangeMessage.set(
          getApiErrorMessage(
            err,
            'We could not change your password. Check your details and try again.',
            {
              0: 'Could not reach the server. Check your internet connection and try again.',
              400: 'Your new password does not meet the requirements. Use at least 8 characters and review any server guidance.',
              401: 'Your current password is incorrect or your session has expired. Check it and try again.',
              422: 'Your new password does not meet the security requirements. Review the password guidance and try again.',
            },
          ),
        );
        this.isChangingPassword.set(false);
      },
    });
  }

  requestProfileDeletion(): void {
    this.deleteProfileErrorMessage.set('');
    this.isConfirmingProfileDeletion.set(true);
  }

  cancelProfileDeletion(): void {
    if (this.isDeletingProfile()) return;

    this.isConfirmingProfileDeletion.set(false);
    this.deleteProfileErrorMessage.set('');
  }

  deleteProfile(): void {
    if (!this.isConfirmingProfileDeletion() || this.isDeletingProfile()) return;

    this.deleteProfileErrorMessage.set('');
    this.isDeletingProfile.set(true);
    this.authService.deleteProfile().subscribe({
      next: () => {
        this.tokenService.removeTokens();
        this.usersService.profile.set(null);
        this.router.navigate(['/auth/login']);
      },
      error: (err) => {
        console.error('Failed to delete profile:', err);
        this.deleteProfileErrorMessage.set(
          getApiErrorMessage(
            err,
            'We could not delete your profile. Try again in a moment.',
            {
              0: 'Could not reach the server. Check your internet connection and try again.',
              401: 'Your session has expired. Sign in again before deleting your profile.',
              403: 'Your account does not have permission to delete this profile.',
            },
          ),
        );
        this.isDeletingProfile.set(false);
      },
    });
  }

loadProfile(): void {
  this.profileErrorMessage.set('');
  this.isLoading.set(true);
  this.usersService.refreshProfile().subscribe({
    next: (res) => {
      this.usersService.profile.set(res.data);
      this.isLoading.set(false);
    },
    error: (err) => {
      console.error('Failed to load profile:', err);
      this.profileErrorMessage.set(
        getApiErrorMessage(
          err,
          'We could not load your profile. Try again or sign in again.',
          {
            0: 'Could not reach the server. Check your internet connection and try again.',
            401: 'Your session has expired. Sign in again to view your profile.',
            403: 'Your account does not have permission to view this profile.',
            404: 'We could not find a profile for this account. Sign in again or contact support.',
          },
        ),
      );
      this.isLoading.set(false);
    }
  });
}

ngOnInit() {
  this.loadProfile();
}
}
