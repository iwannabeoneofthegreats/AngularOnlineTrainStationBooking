import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AuthService } from '../auth-service';
import { LoginRequest } from '../../models/auth.model';
import { TokenService } from '../../services/token-service';
import { finalize, timer } from 'rxjs';
import { UsersService } from '../../services/users-service';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MainService } from '../../services/main-service';
import { email } from '@angular/forms/signals';
import { getApiErrorMessage } from '../../services/api-error-message';
import { Navbar } from '../../pages/navbar/navbar';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Navbar],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private service = inject(AuthService);
  private mainService = inject(MainService)
  private userService = inject(UsersService)
  private tokenService = inject(TokenService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  showForgotPassword = signal(false)
  forgotPasswordEmail = signal('')
  forgotPasswordMessage = signal('')
  forgotPasswordError = signal('')
  isSendingReset = signal(false)

  forgotPassword(): void {

    const email = this.forgotPasswordEmail().trim()
    this.forgotPasswordError.set('')
    this.forgotPasswordMessage.set('')

    if(!email){
      this.forgotPasswordError.set('Please enter your Email.')
      return
    }

    this.isSendingReset.set(true)

    this.mainService.forgotPassword(email).pipe(finalize(() => this.isSendingReset.set(false))).subscribe({
      next: (res) => {
        this.forgotPasswordMessage.set(res.data)
      },
      error: (err) => {
        this.forgotPasswordError.set(
          getApiErrorMessage(
            err,
            'We could not send a reset link. Check the email address and try again.',
            {
              0: 'Could not reach the server. Check your internet connection and try again.',
              400: 'Enter a valid email address and try again.',
              429: 'Too many reset requests. Wait a few minutes before trying again.',
            },
          ),
        );
        console.log(err);
      }
    })

  }

  loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  showPassword = signal(false);
  showLoginSuccess = signal(false);
  errorMessage = signal('');
  isLoading = signal(false);

  login() {
    if (this.isLoading()) return;

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    const body: LoginRequest = { email: email.trim(), password };

    this.errorMessage.set('');
    this.isLoading.set(true);
    this.loginForm.disable();

    this.service.signIn(body).subscribe({
      next: (res) => {
        this.tokenService.setTokens(
          res.data.accessToken,
          res.data.refreshToken
        );
        this.loginForm.enable();
        this.isLoading.set(false);
        this.showLoginSuccess.set(true);

        timer(2200)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe(() => {
            void this.router.navigate(['/']);
          });

        this.userService.getUsersMe().subscribe({
          next: (userRes) => {
            this.userService.profile.set(userRes.data)
            this.router.navigate(['/'])
          },
          error: (err) => {
            this.errorMessage.set(
              getApiErrorMessage(
                err,
                'You are signed in, but we could not load your profile. Please sign in again.',
                {
                  0: 'Could not reach the server to load your profile. Check your connection and sign in again.',
                  401: 'Your session has expired. Sign in again to continue.',
                  403: 'Your account does not have permission to view this profile.',
                },
              ),
            )
            this.tokenService.removeTokens();
          }
        })
      },
      error: (err) => {
        this.errorMessage.set(
          getApiErrorMessage(
            err,
            'We could not sign you in. Check your details and try again.',
            {
              0: 'Could not reach the server. Check your internet connection and try again.',
              400: 'Enter a valid email address and password.',
              401: 'The email address or password is incorrect. Check your details and try again.',
              403: 'Your email address may not be verified yet. Check your inbox for a verification code.',
              429: 'Too many sign-in attempts. Wait a few minutes before trying again.',
            },
          ),
        );
        this.isLoading.set(false);
        this.loginForm.enable();
      }
    });
  }
}
