import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const modifiedReq = req.clone({
    setHeaders: {
      accept: '*/*',
      Authorization: `Bearer ${environment.BearerToken}`
    }
  });

  return next(modifiedReq);
};