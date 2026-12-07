import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('accessToken');

  const modifiedReq = req.clone({
    setHeaders: {
      accept: '*/*',
      ...(token && {
        Authorization: `Bearer ${token}`
      })
    }
  });

  return next(modifiedReq);
};