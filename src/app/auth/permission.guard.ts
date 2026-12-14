import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionsStore } from './permissions.store';

/** Refuse l'acces a une page sans la permission indiquee dans `data.permission` de la route. */
export const permissionGuard: CanActivateFn = (route) => {
  const permission = route.data?.['permission'] as string | undefined;
  if (inject(PermissionsStore).can(permission)) return true;
  return inject(Router).parseUrl('/dashboard');
};
