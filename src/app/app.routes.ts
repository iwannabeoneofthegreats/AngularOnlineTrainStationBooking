import { Routes } from '@angular/router';
import { Main } from './pages/main/main';
import { NotFoundError } from 'rxjs';

export const routes: Routes = [

    {
        path: '', component: Main
    },

    {
        path: 'trains', loadComponent: () => import('./pages/trains/trains').then(m => m.Trains)
    },

    {
        path: 'trains/:id', loadComponent: () => import('./pages/train-details/train-details').then(m => m.TrainDetails)
    },

    {
        path: 'booking/:trainId/:scheduleId',
        loadComponent: () => import('./pages/booking/booking').then(m => m.Booking)
    },

    {
        path: 'auth/register', loadComponent: () => import('./auth/register/register').then(m => m.Register)
    },

    {
        path: 'auth/login', loadComponent: () => import('./auth/login/login').then(m => m.Login)
    },

    {
        path: 'profile', loadComponent: () => import('./pages/profile/profile').then(m => m.Profile)
    },

    {
        path: 'auth/reset-password', loadComponent: () => import('./pages/reset-password/reset-password').then(m => m.ResetPassword)
    },

    {
        path: '**', component: NotFoundError
    }

    


];
