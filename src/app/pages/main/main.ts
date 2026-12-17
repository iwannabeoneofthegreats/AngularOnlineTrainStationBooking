import { Component, inject, OnInit, signal } from '@angular/core';
import { Navbar } from '../navbar/navbar';
import { MainService } from '../../services/main-service';
import { Schedule, Train } from '../../models/trains.model';
import { finalize } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { getApiErrorMessage } from '../../services/api-error-message';

@Component({
  selector: 'app-main',
  imports: [Navbar, RouterLink, FormsModule],
  templateUrl: './main.html',
  styleUrl: './main.scss',
})
export class Main implements OnInit {

  private service = inject(MainService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  trains = signal<Train[]>([]);
  schedules = signal<Schedule[]>([]);
  isLoading = signal(false);
  isSchedulesLoading = signal(false);
  hasError = signal(false);
  hasSchedulesError = signal(false);
  errorMessage = signal('');
  schedulesErrorMessage = signal('');
  origin = signal('')
  destination = signal('')
  departureDate = signal('');
  successMessage = signal('');
  isToastLeaving = signal(false);

  getTrains() {
    this.isLoading.set(true);
    this.hasError.set(false);
    this.errorMessage.set('');

    this.service.getTrains(4)
      .pipe(
        finalize(() => this.isLoading.set(false))
      )
      .subscribe({
        next: (res) => {
          this.trains.set(res.data.items ?? []);
        },
        error: (err) => {
          this.hasError.set(true);
          this.errorMessage.set(
            getApiErrorMessage(
              err,
              'We could not load the train list. Try again in a moment.',
              {
                0: 'Could not reach the server. Check your internet connection and try again.',
              },
            ),
          );
        }
      });
  }

  getSchedules() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.hasSchedulesError.set(false);
    this.schedulesErrorMessage.set('');

    if (!Number.isInteger(id) || id <= 0) {
      this.hasSchedulesError.set(true);
      this.schedulesErrorMessage.set('Invalid train ID.');
      return;
    }

    this.isSchedulesLoading.set(true);

    this.service.getSchedules(id)
      .pipe(
        finalize(() => this.isSchedulesLoading.set(false))
      )
      .subscribe({
        next: (res) => {
          this.schedules.set(res.schedules ?? []);
        },
        error: (err) => {
          this.hasSchedulesError.set(true);
          this.schedulesErrorMessage.set(
            getApiErrorMessage(
              err,
              'We could not load schedules for this train. Try again in a moment.',
              {
                0: 'Could not reach the server. Check your internet connection and try again.',
                404: 'We could not find schedules for this train. Choose another train or check back later.',
              },
            ),
          );
        }
      });
  }

  findTrains() {
    this.router.navigate(['/trains'], {
      queryParams: {
        origin: this.origin(),
        destination: this.destination(),
        departureDate: this.departureDate()
      }
    })
  }

  ngOnInit() {
    this.getTrains();
    this.getSchedules();

    const message = history.state?.successMessage;

    if (message) {
      this.successMessage.set(message);
      this.isToastLeaving.set(false);

      setTimeout(() => {
        this.isToastLeaving.set(true);

        setTimeout(() => {
          this.successMessage.set('');
          this.isToastLeaving.set(false);
        }, 500);

      }, 2500);
    }
  }
}