import { Component, computed, inject, signal } from '@angular/core';
import { PermissionsStore } from '../../auth/permissions.store';
import { BienFormComponent } from '../../components/bien-form/bien-form.component';
import { GenericTableComponent } from '../../components/generic-table/generic-table.component';
import { AppButtons } from '../../interfaces/bottons';
import { errorMessage } from '../../interfaces/PageableResponse';
import { EllipsisInterface } from '../../interfaces/Table-helper';
import { Bien, STATUT_LABELS, StatutBien } from '../../Models/Patrimoine/Bien';
import { BiensService } from '../../services/BiensService';
import { BiensStore } from '../../store/biens.store';
import { AlertFrontStore } from '../../store/front-alerts.store';
import { ActionFunctionType, ActionsDistributor } from '../../utils/ActionsDistrubitorService';
import { ActionsFunctionsInterface } from '../../utils/Actionsinterface';
import { visibleButtons, visibleItems } from '../../utils/permission-buttons';

/** Base patrimoniale : liste, recherche, filtre par statut, fiche (consultation / saisie / workflow). */
@Component({
  selector: 'app-inventaire',
  standalone: true,
  imports: [GenericTableComponent, BienFormComponent],
  templateUrl: './inventaire.component.html',
  styleUrl: './inventaire.component.scss',
})
export class InventaireComponent implements ActionsFunctionsInterface {
  private readonly permissions = inject(PermissionsStore);
  private readonly service = inject(BiensService);
  private readonly actions = inject(ActionsDistributor);
  private readonly alerts = inject(AlertFrontStore);
  readonly store = inject(BiensStore);

  readonly buttons = computed(() =>
    visibleButtons(this.permissions, 'PATRIMOINE', AppButtons['BIENS']),
  );
  readonly items = computed<EllipsisInterface[]>(() =>
    visibleItems(this.permissions, 'PATRIMOINE', [
      {
        label: 'Consulter',
        icon: 'pi pi-eye',
        action: ActionFunctionType.VIEW,
        class: 'button-consulter',
      },
      {
        label: 'Modifier',
        icon: 'pi pi-pencil',
        action: ActionFunctionType.MODIFY,
        class: 'button-modifier',
      },
      {
        label: 'Supprimer',
        icon: 'pi pi-trash',
        action: ActionFunctionType.DELETE,
        class: 'button-supprimer',
      },
    ]),
  );

  readonly statuts: { value: '' | StatutBien; label: string }[] = [
    { value: '', label: 'Tous' },
    ...(Object.entries(STATUT_LABELS) as [StatutBien, string][]).map(([value, label]) => ({
      value,
      label,
    })),
  ];

  readonly dialogOpen = signal(false);
  readonly editing = signal<Bien | null>(null);

  actionsDistributor(event: ActionFunctionType | string) {
    this.actions.distributeAction(event, this);
  }

  filterStatut(statut: string) {
    this.store.updateFilter({ statut });
  }

  ajouterAction(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  /** Consulter et Modifier ouvrent la meme fiche : elle se verrouille seule selon le statut et les droits. */
  modifierAction(): void {
    const row = this.store.selectedData();
    if (!row) return;
    this.editing.set(row);
    this.dialogOpen.set(true);
  }

  consulterAction(): void {
    this.modifierAction();
  }

  supprimerAction(): void {
    const row = this.store.selectedData();
    if (!row) return;
    this.service.remove(row.id).subscribe({
      next: () => {
        this.alerts.success('Bien supprimé', 2000);
        this.store.setSelectedData(null);
        this.store.loadData();
      },
      error: (e) => this.alerts.error(errorMessage(e, 'Suppression impossible'), 5000),
    });
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
    this.editing.set(null);
    this.store.setSelectedData(null);
  }

  onSaved(): void {
    this.closeDialog();
    this.store.loadData();
  }

  // Pas d'export ni d'import cote backend pour l'instant.
  exporterAction(): void {}
  importerAction(): void {}
}
