import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MainService } from '../../services/main-service';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Train } from '../../models/trains.model';
import { finalize } from 'rxjs';
import { Navbar } from '../navbar/navbar';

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
              err.status === 0
                ? 'Unable to connect to the server. Check your internet connection.'
                : `Failed to load trains. Error: ${err.status}`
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
            err.status === 0
              ? 'Unable to connect to the server. Check your internet connection.'
              : `Failed to filter trains. Error: ${err.status}`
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
