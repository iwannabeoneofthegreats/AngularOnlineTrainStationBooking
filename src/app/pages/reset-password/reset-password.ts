import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MainService } from '../../services/main-service';
import { ResetPasswordRequest } from '../../models/auth.model';
import { getApiErrorMessage } from '../../services/api-error-message';

@Component({
  selector: 'app-reset-password',
  imports: [],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.scss',
})
export class ResetPassword implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly mainService = inject(MainService);

  token = signal('');
  newPassword = signal('');
  showPassword = signal(false);
  isResettingPassword = signal(false);
  resetPasswordSucceeded = signal(false);
  resetPasswordError = signal('');

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');

    if (token) {
      this.token.set(token);
    }
  }

  resetPassword(): void {
    if (this.isResettingPassword() || !this.token()) return;

    if (this.newPassword().length < 8) {
      this.resetPasswordError.set('Your password must be at least 8 characters.');
      return;
    }

    this.resetPasswordError.set('');
    this.isResettingPassword.set(true);

    const body: ResetPasswordRequest = {
      token: this.token(),
      password: this.newPassword()
    };

    this.mainService.resetPassword(body).subscribe({
      next: (res) => {
        console.log('Password successfully reset!', res.data);
        this.newPassword.set('');
        this.resetPasswordSucceeded.set(true);
        this.isResettingPassword.set(false);
      },
      error: (err) => {
        console.error('Password failed to reset:', err);
        this.resetPasswordError.set(
          getApiErrorMessage(
            err,
            'We could not reset your password. Check the new password and try again.',
            {
              0: 'Could not reach the server. Check your internet connection and try again.',
              400: 'This reset link is invalid or has expired. Request a new link and try again.',
              401: 'This reset link is invalid or has expired. Request a new link and try again.',
              410: 'This reset link has expired. Request a new link and try again.',
              422: 'Your new password does not meet the security requirements. Review the password guidance and try again.',
            },
          ),
        );
        this.isResettingPassword.set(false);
      }
    });
  }
}