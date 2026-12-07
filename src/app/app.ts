import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './pages/navbar/navbar';
import { Main } from './pages/main/main';
import { UsersService } from './services/users-service';
import { TokenService } from './services/token-service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, Main],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('OnlineTrainStationBooking');

  private userService = inject(UsersService)
  private tokenService = inject(TokenService)

  constructor() {
    const token = this.tokenService.getAccessToken();

    if (token) {
      this.userService.getUsersMe().subscribe({
        next: (res) => {
          this.userService.profile.set(res.data);
        },
        error: () => {
          this.tokenService.removeTokens();
          this.userService.profile.set(null);
        }
      });
    }
  }
}
