import { Component, computed, inject, signal } from '@angular/core';
import { saveAs } from 'file-saver';
import { PermissionsStore } from '../../auth/permissions.store';
import { GenericTableComponent } from '../../components/generic-table/generic-table.component';
import { UtilisateurCreateComponent } from '../../components/utilisateur-create/utilisateur-create.component';
import { AppButtons } from '../../interfaces/bottons';
import { errorMessage } from '../../interfaces/PageableResponse';
import { EllipsisInterface } from '../../interfaces/Table-helper';
import { statusUtilisateur, Utilisateur } from '../../Models/Utilisateur/Utilisateurs';
import { UtilisateursService } from '../../services/UtilisateursService';
import { AlertFrontStore } from '../../store/front-alerts.store';
import { UsersStore } from '../../store/users.store';
import { ActionFunctionType, ActionsDistributor } from '../../utils/ActionsDistrubitorService';
import { ActionsFunctionsInterface } from '../../utils/Actionsinterface';
import { visibleButtons, visibleItems } from '../../utils/permission-buttons';

@Component({
  selector: 'app-utilisateurs',
  standalone: true,
  imports: [GenericTableComponent, UtilisateurCreateComponent],
  templateUrl: './utilisateurs.component.html',
  styleUrl: './utilisateurs.component.scss',
})
export class UtilisateursComponent implements ActionsFunctionsInterface {
  private readonly permissions = inject(PermissionsStore);
  private readonly service = inject(UtilisateursService);
  private readonly actions = inject(ActionsDistributor);
  private readonly alerts = inject(AlertFrontStore);
  readonly userStore = inject(UsersStore);

  /** Boutons et actions de ligne limites a ce que l'utilisateur connecte a le droit de faire. */
  readonly buttons = computed(() => visibleButtons(this.permissions, 'USERS', AppButtons['UTILISATEURS']));
  readonly items = computed<EllipsisInterface[]>(() =>
    visibleItems(this.permissions, 'USERS', [
      { label: 'Modifier', icon: 'pi pi-pencil', action: ActionFunctionType.MODIFY, class: 'button-modifier' },
    ])
  );

  statusUtilisateur = statusUtilisateur;

  /** Dialogue ouvert ? `editing` vaut l'utilisateur modifie, ou null pour une creation. */
  readonly dialogOpen = signal(false);
  readonly editing = signal<Utilisateur | null>(null);

  actionsDistributor(event: ActionFunctionType | string) {
    this.actions.distributeAction(event, this);
  }

  ajouterAction(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  modifierAction(): void {
    const row = this.userStore.selectedData();
    if (!row) return;
    this.editing.set(row);
    this.dialogOpen.set(true);
  }

  exporterAction(): void {
    const { page, size, ...criteria } = this.userStore.filter();
    this.service.exportUtilisateurs(criteria).subscribe({
      next: (blob) => saveAs(blob, 'utilisateurs.xlsx'),
      error: (e) => this.alerts.error(errorMessage(e, 'Export impossible'), 4000),
    });
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
    this.editing.set(null);
    this.userStore.setSelectedData(null);
  }

  onSaved(): void {
    this.closeDialog();
    this.userStore.loadData();
  }

  // Pas de suppression ni d'import cote backend : ces actions ne sont pas proposees.
  supprimerAction(): void {}
  consulterAction(): void {}
  importerAction(): void {}
}
