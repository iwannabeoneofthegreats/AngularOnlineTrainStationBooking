import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MainService } from '../../services/main-service';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Train } from '../../models/trains.model';
import { finalize } from 'rxjs';
import { Navbar } from '../navbar/navbar';
import { getApiErrorMessage } from '../../services/api-error-message';

@Component({
  selector: 'app-trains',
  imports: [FormsModule, Navbar, RouterLink],
  templateUrl: './trains.html',
  styleUrl: './trains.scss',
})
export class Trains {

  private service = inject(MainService);
  private route = inject(ActivatedRoute);

  trains = signal<Train[]>([]);
  isLoading = signal(false);
  hasError = signal(false);
  errorMessage = signal('');
  origin = '';
  destination = '';


  getTrains() {
      this.isLoading.set(true);
      this.hasError.set(false);
      this.errorMessage.set('');
  
      this.service.getTrains(5)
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

  getFilteredTrains() {
    if (!this.origin.trim() && !this.destination.trim()) {
      this.getTrains();
      return;
    }

    this.isLoading.set(true);
    this.hasError.set(false);
    this.errorMessage.set('');

    this.service.filterTrains(this.origin.trim(), this.destination.trim())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (res) => {
          this.trains.set(res.data.items ?? []);
        },
        error: (err) => {
          this.hasError.set(true);
          this.errorMessage.set(
            getApiErrorMessage(
              err,
              'We could not find trains for those stations. Check the station names and try again.',
              {
                0: 'Could not reach the server. Check your internet connection and try again.',
                400: 'Those station names are not valid. Check them and try again.',
              },
            ),
          );
        }
      });
  }

  ngOnInit() {
    const queryParams = this.route.snapshot.queryParamMap;
    this.origin = queryParams.get('origin') ?? '';
    this.destination = queryParams.get('destination') ?? '';

    if (this.origin.trim() || this.destination.trim()) {
      this.getFilteredTrains();
    } else {
      this.getTrains();
    }
  }


}
