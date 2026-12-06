import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Component, inject, OnDestroy, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar implements AfterViewInit, OnDestroy {
  private readonly document = inject(DOCUMENT);
  isPastHero = signal(false);
  private heroObserver?: IntersectionObserver;

  ngAfterViewInit() {
    const hero = this.document.querySelector('.hero-art, .trains-hero, .details-hero');
    if (!hero || typeof IntersectionObserver === 'undefined') {
      return;
    }

    this.heroObserver = new IntersectionObserver(([entry]) => {
      if (entry) {
        this.isPastHero.set(!entry.isIntersecting);
      }
    });
    this.heroObserver.observe(hero);
  }

  ngOnDestroy() {
    this.heroObserver?.disconnect();
  }
}
