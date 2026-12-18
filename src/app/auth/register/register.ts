
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../auth-service';
import {
  RegisterRequest,
  VerificationRequest
} from '../../models/auth.model';
import { finalize, timer } from 'rxjs';
import { TokenService } from '../../services/token-service';
import { getApiErrorMessage } from '../../services/api-error-message';
import { Router, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Navbar } from '../../pages/navbar/navbar';

@Component({
  selector: 'app-register',
  imports: [RouterLink, ReactiveFormsModule, Navbar],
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
  isResendingVerification = signal(false);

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
        validators: [
          Validators.required,
          Validators.minLength(6),
          Validators.maxLength(6),
          Validators.pattern(/^\d{6}$/),
        ],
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
            getApiErrorMessage(
              err,
              'We could not create your account. Check your details and try again.',
              {
                0: 'Could not reach the server. Check your internet connection and try again.',
                400: 'Some details are missing or invalid. Review the form requirements and try again.',
                409: 'An account with this email already exists. Sign in or use a different email address.',
                422: 'Some details do not meet the account requirements. Review the form and try again.',
              },
            ),
          );
        }
      });
  }

  resendVerificationEmail(): void {
    if (this.isResendingVerification() || this.isVerificationLoading()) return;

    const email = this.registerForm.controls.email.value.trim();
    if (!email) {
      this.errorMessage.set('Enter your email address before requesting a new code.');
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');
    this.isResendingVerification.set(true);

    this.service.resendVerifyEmail(email)
      .pipe(finalize(() => this.isResendingVerification.set(false)))
      .subscribe({
        next: () => {
          this.successMessage.set('A new verification code has been sent to your email.');
        },
        error: (err) => {
          this.errorMessage.set(
            getApiErrorMessage(
              err,
              'We could not resend the verification code. Try again in a moment.',
              {
                0: 'Could not reach the server. Check your internet connection and try again.',
                400: 'The email address is missing or invalid. Return to registration and check it.',
                404: 'We could not find a pending registration for this email address. Register again to receive a code.',
                409: 'This email address may already be verified. Try signing in instead.',
                429: 'Too many verification requests. Wait a few minutes before requesting another code.',
              },
            ),
          );
        },
      });
  }

  onVerificationCodeInput(event: Event): void {
    const input = event.target as HTMLInputElement;

    const code = input.value
      .replace(/\D/g, '')
      .slice(0, 6);

    input.value = code;

    this.verificationForm.controls.verificationCode.setValue(code);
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
            getApiErrorMessage(
              err,
              'We could not verify your email. Check the code and try again.',
              {
                0: 'Could not reach the server. Check your internet connection and try again.',
                400: 'That verification code is incorrect or has expired. Request a new code and try again.',
                410: 'That verification code has expired. Request a new code and try again.',
                429: 'Too many verification attempts. Wait a few minutes before trying again.',
              },
            ),
          );
        }
      });
  }

  onOtpInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const container = input.parentElement;

    if (!container) return;

    const inputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('.verification-digit')
    );

    const digits = input.value.replace(/\D/g, '').slice(0, 6);

    // Handles browser autofill or multiple digits entered at once.
    if (digits.length > 1) {
      digits.split('').forEach((digit, i) => {
        if (inputs[index + i]) {
          inputs[index + i].value = digit;
        }
      });
    } else {
      input.value = digits;
    }

    const code = inputs.map((item) => item.value).join('');

    this.verificationForm.controls.verificationCode.setValue(code);

    if (digits.length > 0) {
      const nextIndex = Math.min(index + digits.length, 5);
      inputs[nextIndex]?.focus();
    }
  }

  onOtpKeydown(index: number, event: KeyboardEvent): void {
    const input = event.target as HTMLInputElement;
    const container = input.parentElement;

    if (!container) return;

    const inputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('.verification-digit')
    );

    if (event.key === 'Backspace' && !input.value && index > 0) {
      event.preventDefault();

      inputs[index - 1].value = '';
      inputs[index - 1].focus();

      const code = inputs.map((item) => item.value).join('');
      this.verificationForm.controls.verificationCode.setValue(code);
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      inputs[index - 1].focus();
    }

    if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      inputs[index + 1].focus();
    }
  }

  onOtpPaste(event: ClipboardEvent): void {
    event.preventDefault();

    const container = (event.target as HTMLInputElement).parentElement;

    if (!container) return;

    const inputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('.verification-digit')
    );

    const code = event.clipboardData
      ?.getData('text')
      .replace(/\D/g, '')
      .slice(0, 6) ?? '';

    inputs.forEach((input, index) => {
      input.value = code[index] ?? '';
    });

    this.verificationForm.controls.verificationCode.setValue(code);

    const focusIndex = Math.min(code.length, 5);
    inputs[focusIndex]?.focus();
  }
  
}
