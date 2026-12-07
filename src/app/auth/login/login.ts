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

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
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
        this.forgotPasswordError.set('Something went wrong, please try again')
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
              err.status === 0
              ? 'Unable to connect to the server. Please check your internet connection.'
              : err.status === 401
              ? 'Your session could not be verified. Please sign in again.'
              : 'Login succeeded, but we could not load your profile. Please try again.'
            )
            this.tokenService.removeTokens();
          }
        })
      },
      error: (err) => {
        this.errorMessage.set(
          err.status === 0
            ? 'Unable to connect to the server.'
            : err.status === 401
              ? 'Incorrect email or password.'
              : 'Sign in failed. Please try again.'
        );
        this.isLoading.set(false);
        this.loginForm.enable();
      }
    });
  }
}
