import { CommonModule, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { TrainDetails as TrainDetailsModel } from '../../models/trains.model';
import { MainService } from '../../services/main-service';
import { Navbar } from '../navbar/navbar';
import { UsersService } from '../../services/users-service';
import { getApiErrorMessage } from '../../services/api-error-message';

@Component({
  selector: 'app-train-details',
  imports: [CommonModule, Navbar, RouterLink],
  templateUrl: './train-details.html',
  styleUrl: './train-details.scss',
})
export class TrainDetails implements OnInit {

  private readonly service = inject(MainService);
  private readonly route = inject(ActivatedRoute);
  private userService = inject(UsersService);

  profile = this.userService.profile;
  trainDetails = signal<TrainDetailsModel | null>(null);
  isLoading = signal(false);
  hasError = signal(false);
  errorMessage = signal('');

  scrollToSection(sectionId: 'coaches' | 'schedules', event: MouseEvent): void {
    event.preventDefault();
    window.history.pushState(null, '', `#${sectionId}`);

    document.getElementById(sectionId)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  getTrainDetails() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.trainDetails.set(null);
    this.hasError.set(false);
    this.errorMessage.set('');

    if (!Number.isInteger(id) || id <= 0) {
      this.hasError.set(true);
      this.errorMessage.set('Invalid train ID.');
      return;
    }

    this.isLoading.set(true);

    this.service.getTrainDetails(id)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (res) => {
          if (!res.data) {
            this.hasError.set(true);
            this.errorMessage.set('The server returned no details for this train.');
            return;
          }
          this.trainDetails.set(res.data);
        },
        error: (err) => {
          this.hasError.set(true);
          this.errorMessage.set(
            getApiErrorMessage(
              err,
              'We could not load this train’s details. Try again in a moment.',
              {
                0: 'Could not reach the server. Check your internet connection and try again.',
                404: 'We could not find this train. Return to the train list and choose another.',
              },
            ),
          );
        }
      });
  }

  formatDeparture(value: string): string {
    const departure = new Date(value);
    if (Number.isNaN(departure.getTime())) {
      return value;
    }

    return departure.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  ngOnInit() {
    this.getTrainDetails();
  }
}
