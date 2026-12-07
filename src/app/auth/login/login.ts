import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AuthService } from '../auth-service';
import { LoginRequest } from '../../models/auth.model';
import { TokenService } from '../../services/token-service';
import { timer } from 'rxjs';
import { UsersService } from '../../services/users-service';

@Component({
  selector: 'app-login',
  imports: [],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private service = inject(AuthService);
  private userService = inject(UsersService)
  private tokenService = inject(TokenService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  email = signal('');
  password = signal('');
  showPassword = signal(false);
  showLoginSuccess = signal(false);
  errorMessage = signal('');
  isLoading = signal(false);

  login() {
    if (this.isLoading()) return;

    const email = this.email().trim();
    const password = this.password();

    if (!email || !password) {
      this.errorMessage.set('Enter your email and password.');
      return;
    }

    const body: LoginRequest = { email, password };

    this.errorMessage.set('');
    this.isLoading.set(true);

    this.service.signIn(body).subscribe({
      next: (res) => {
        this.tokenService.setTokens(
          res.data.accessToken,
          res.data.refreshToken
        );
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
      }
    });
  }
}
