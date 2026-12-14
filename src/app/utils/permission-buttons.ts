import { PermissionsStore } from '../auth/permissions.store';
import { TableButtonsInterface, EllipsisInterface } from '../interfaces/Table-helper';

/** Action de la table -> verbe de permission (le module vient de la page, ex. USERS). */
const VERB: Record<string, string> = {
  ADD: 'CREATE',
  MODIFY: 'UPDATE',
  DELETE: 'DELETE',
  VIEW: 'READ',
  EXPORT: 'EXPORT',
  IMPORT: 'CREATE',
};

function allowed(permissions: PermissionsStore, module: string, action: string): boolean {
  const verb = VERB[action];
  return !verb || permissions.can(`${module}-${verb}`);
}

export function visibleButtons(
  permissions: PermissionsStore,
  module: string,
  buttons: TableButtonsInterface[]
): TableButtonsInterface[] {
  return buttons.filter((b) => allowed(permissions, module, String(b.action)));
}

export function visibleItems(
  permissions: PermissionsStore,
  module: string,
  items: EllipsisInterface[]
): EllipsisInterface[] {
  return items.filter((i) => allowed(permissions, module, String(i.action)));
}
