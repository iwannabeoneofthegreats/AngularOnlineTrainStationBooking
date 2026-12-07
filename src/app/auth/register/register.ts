
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../auth-service';
import {
  RegisterRequest,
  VerificationRequest
} from '../../models/auth.model';
import { finalize, timer } from 'rxjs';
import { TokenService } from '../../services/token-service';
import { Router, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-register',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './register.html',
  styleUrl: './register.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {

  private service = inject(AuthService);
  private tokenService = inject(TokenService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  isLoading = signal(false);
  isVerificationLoading = signal(false);

  registerForm = new FormGroup({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
  });
  verificationForm = new FormGroup({
    verificationCode: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  showPassword = signal(false);
  showVerification = signal(false);
  showVerificationSuccess = signal(false);

  errorMessage = signal('');
  successMessage = signal('');

  register() {
    if (this.isLoading()) return;

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { firstName, lastName, email, password } = this.registerForm.getRawValue();
    const body: RegisterRequest = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      password,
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

    if (this.verificationForm.invalid) {
      this.verificationForm.markAllAsTouched();
      return;
    }

    const code = this.verificationForm.controls.verificationCode.value;
    const body: VerificationRequest = {
      email: this.registerForm.controls.email.value.trim(),
      code: code.trim(),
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
