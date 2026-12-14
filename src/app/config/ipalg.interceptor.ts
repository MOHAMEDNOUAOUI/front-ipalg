import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { KeycloakService } from '../auth/keycloak.service';
import { authEnabled, runtimeConfig } from '../environments/runtime-config';

/** Ajoute le jeton Keycloak, uniquement vers l'API de l'application (jamais vers un tiers). */
export const Iplaginterceptor: HttpInterceptorFn = (req, next) => {
  if (!authEnabled || !req.url.startsWith(runtimeConfig.API_URL)) return next(req);
  const kc = inject(KeycloakService);
  return from(kc.freshToken()).pipe(
    switchMap((token) =>
      next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req),
    ),
  );
};
