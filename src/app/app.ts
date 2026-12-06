import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './pages/navbar/navbar';
import { Main } from './pages/main/main';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, Main],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('OnlineTrainStationBooking');
}
