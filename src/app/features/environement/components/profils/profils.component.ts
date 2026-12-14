import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { PermissionsStore } from '../../../../auth/permissions.store';
import { GenericTableComponent } from '../../../../components/generic-table/generic-table.component';
import { GenericTableFooter } from '../../../../components/generic-table-footer/generic-table-footer';
import { AppButtons } from '../../../../interfaces/bottons';
import { errorMessage } from '../../../../interfaces/PageableResponse';
import { EllipsisInterface } from '../../../../interfaces/Table-helper';
import { Profil } from '../../../../Models/Environnement/Profil';
import { ProfileService } from '../../../../services/Profiles/profile-service';
import { AlertFrontStore } from '../../../../store/front-alerts.store';
import { ProfileStore } from '../../../../store/profile.store';
import { ActionFunctionType, ActionsDistributor } from '../../../../utils/ActionsDistrubitorService';
import { ActionsFunctionsInterface } from '../../../../utils/Actionsinterface';
import { visibleButtons, visibleItems } from '../../../../utils/permission-buttons';
import { ProfilFormComponent } from './profil-form/profil-form.component';

/** Les profils sont geres par le service des utilisateurs : leurs droits sont ceux de USERS-*. */
const MODULE = 'USERS';

@Component({
  selector: 'app-profils',
  standalone: true,
  imports: [CommonModule, GenericTableComponent, GenericTableFooter, ProfilFormComponent],
  templateUrl: './profils.component.html',
  styleUrl: './profils.component.scss',
})
export class ProfilsComponent implements ActionsFunctionsInterface {
  private readonly permissions = inject(PermissionsStore);
  private readonly service = inject(ProfileService);
  private readonly actions = inject(ActionsDistributor);
  private readonly alerts = inject(AlertFrontStore);
  readonly profileStore = inject(ProfileStore);

  readonly bottons = computed(() => visibleButtons(this.permissions, MODULE, AppButtons['profilePage']));
  readonly items = computed<EllipsisInterface[]>(() =>
    visibleItems(this.permissions, MODULE, [
      { label: 'Modifier', icon: 'pi pi-pencil', action: ActionFunctionType.MODIFY, class: 'button-modifier' },
      { label: 'Supprimer', icon: 'pi pi-trash', action: ActionFunctionType.DELETE, class: 'button-supprimer' },
    ])
  );

  readonly dialogOpen = signal(false);
  readonly editing = signal<Profil | null>(null);

  actionsDistributor(event: ActionFunctionType | string) {
    this.actions.distributeAction(event, this);
  }

  ajouterAction(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  modifierAction(): void {
    const row = this.profileStore.selectedData();
    if (!row) return;
    this.editing.set(row);
    this.dialogOpen.set(true);
  }

  supprimerAction(): void {
    const row = this.profileStore.selectedData();
    if (!row) return;
    this.service.remove(row.id).subscribe({
      next: () => {
        this.alerts.success('Profil supprimé', 2000);
        this.profileStore.setSelectedData(null);
        this.profileStore.loadData();
      },
      // Profil encore utilise ou profil systeme : le backend explique pourquoi.
      error: (e) => this.alerts.error(errorMessage(e, 'Suppression impossible'), 5000),
    });
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
    this.editing.set(null);
    this.profileStore.setSelectedData(null);
  }

  onSaved(): void {
    this.closeDialog();
    this.profileStore.loadData();
  }

  // Non proposes : pas d'export, d'import ni de consultation separee.
  consulterAction(): void {}
  exporterAction(): void {}
  importerAction(): void {}
}
