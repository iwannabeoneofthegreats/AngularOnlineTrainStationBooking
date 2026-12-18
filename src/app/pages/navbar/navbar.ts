import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  Component,
  inject,
  OnDestroy,
  signal
} from '@angular/core';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { UsersService } from '../../services/users-service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar implements AfterViewInit, OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly userService = inject(UsersService);
  private readonly router = inject(Router);

  isPastHero = signal(false);
  isProfilePage = signal(false);
  isAuthPage = signal(false);
  isMenuOpen = signal(false);

  profile = this.userService.profile;

  private heroObserver?: IntersectionObserver;
  private routerSubscription?: Subscription;

  constructor() {
    this.updateProfilePage();

    this.routerSubscription = this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd)
      )
      .subscribe(() => {
        this.updateProfilePage();
        this.closeMenu();
      });
  }

  toggleMenu(): void {
    this.isMenuOpen.update((isOpen) => !isOpen);
  }

  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  private updateProfilePage(): void {
    this.isProfilePage.set(
      this.router.url.startsWith('/profile')
    );
    this.isAuthPage.set(
      this.router.url.startsWith('/auth/login') ||
      this.router.url.startsWith('/auth/register')
    );
  }

  ngAfterViewInit(): void {
    const hero = this.document.querySelector(
      '.hero-art, .trains-hero, .details-hero'
    );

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

  ngOnDestroy(): void {
    this.heroObserver?.disconnect();
    this.routerSubscription?.unsubscribe();
  }
}