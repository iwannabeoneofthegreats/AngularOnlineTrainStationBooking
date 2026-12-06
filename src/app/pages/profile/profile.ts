import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UsersService } from '../../services/users-service';
import { UserRequest } from '../../models/auth.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-profile',
  imports: [RouterLink, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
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
