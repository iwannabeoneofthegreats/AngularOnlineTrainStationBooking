import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UsersService } from '../../services/users-service';
import { ChangePasswordRequest, UserRequest } from '../../models/auth.model';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const { newPassword, confirmPassword } = control.value as {
    newPassword: string;
    confirmPassword: string;
  };

  return newPassword === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-profile',
  imports: [RouterLink, FormsModule, ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile implements OnInit {
  private usersService = inject(UsersService);

  profile = this.usersService.profile;
  isEditing = signal(false)
  isLoading = signal(true);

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

  editProfile() {
  const user = this.profile();

  if (!user) return;

  this.firstName.set(user.firstName);
  this.lastName.set(user.lastName);
  this.email.set(user.email);
  this.phoneNumber.set(user.details.phoneNumber || '');
  this.address.set(user.details.address || '');
  this.pictureUrl.set(user.details.pictureUrl || '');
  this.dateOfBirth.set(user.details.dob || '');

  this.isEditing.set(true);
}

  updateProfile() {

  const body: UserRequest = {
    firstName: this.firstName(),
    lastName: this.lastName(),
    email: this.email(),
    phoneNumber: this.phoneNumber(),
    address: this.address(),
    pictureUrl: this.pictureUrl(),
    dateOfBirth: this.dateOfBirth()
  };

  this.usersService.changeUserInformation(body).subscribe({
    next: (res) => {
      console.log('Profile updates successfully', res.data);
      this.usersService.refreshProfile();
      this.isEditing.set(false)
    },
    error: (err) => {
      console.log(err);
      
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
          'Unable to change your password. Check your current password and try again.',
        );
        this.isChangingPassword.set(false);
      },
    });
  }

ngOnInit() {
  console.log('Profile component initialized');

  this.usersService.getUsersMe().subscribe({
    next: (res) => {
      console.log('FULL API RESPONSE:', res);
      console.log('USER DATA:', res.data);

      this.usersService.profile.set(res.data);

      console.log('PROFILE SIGNAL:', this.usersService.profile());

      this.isLoading.set(false);
    },
    error: (err) => {
      console.error('PROFILE REQUEST FAILED:', err);
      this.isLoading.set(false);
    }
  });
}





}
