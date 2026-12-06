
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../auth-service';
import {
  RegisterRequest,
  VerificationRequest
} from '../../models/auth.model';
import { finalize, timer } from 'rxjs';
import { TokenService } from '../../services/token-service';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-register',
  imports: [RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {

  private service = inject(AuthService);
  private tokenService = inject(TokenService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  isLoading = signal(false);
  isVerificationLoading = signal(false);

  firstName = signal('');
  lastName = signal('');
  email = signal('');
  password = signal('');

  showPassword = signal(false);
  showVerification = signal(false);
  showVerificationSuccess = signal(false);

  verificationCode = signal('');

  errorMessage = signal('');
  successMessage = signal('');

  register() {
    if (this.isLoading()) return;

    const body: RegisterRequest = {
      firstName: this.firstName().trim(),
      lastName: this.lastName().trim(),
      email: this.email().trim(),
      password: this.password()
    };

    this.errorMessage.set('');
    this.successMessage.set('');
    this.isLoading.set(true);

    this.service.register(body)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (res) => {
          this.successMessage.set(
            'A verification code has been sent to your email.'
          );

          this.showVerification.set(true);
        },

        error: (err) => {
          this.errorMessage.set(
            err.status === 0
              ? 'Unable to connect to the server.'
              : err.status === 409
                ? 'An account with this email already exists.'
                : `Registration failed. Error: ${err.status}`
          );
        }
      });
  }

  verification() {
    if (this.isVerificationLoading()) return;

    if (!this.verificationCode().trim()) {
      this.errorMessage.set('Please enter your verification code.');
      return;
    }

    const body: VerificationRequest = {
      email: this.email().trim(),
      code: this.verificationCode().trim()
    };

    this.errorMessage.set('');
    this.successMessage.set('');
    this.isVerificationLoading.set(true);

    this.service.verifyEmail(body)
      .pipe(finalize(() => this.isVerificationLoading.set(false)))
      .subscribe({
        next: (res) => {
          this.tokenService.setTokens(
            res.data.accessToken,
            res.data.refreshToken
          );

          this.successMessage.set('Email verified successfully!');
          this.showVerificationSuccess.set(true);

          timer(2200)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
              void this.router.navigate(['/']);
            });
        },

        error: (err) => {
          this.errorMessage.set(
            err.status === 400
              ? 'Invalid or expired verification code.'
              : err.status === 0
                ? 'Unable to connect to the server.'
                : 'Verification failed. Please try again.'
          );
        }
      });
  }
}
