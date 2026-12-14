import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { PermissionsStore } from '../../../../auth/permissions.store';
import { errorMessage } from '../../../../interfaces/PageableResponse';
import { Niveau, Valeur } from '../../../../Models/Environnement/Categorie';
import { CategoriesService } from '../../../../services/CategoriesService';
import { AlertFrontStore } from '../../../../store/front-alerts.store';

/** Les liens d'une valeur du niveau choisi vers les valeurs d'un autre niveau. */
export interface LienRow {
  valeur: Valeur;
  liens: Valeur[];
}

/** Tous les liens entre le niveau choisi et un autre niveau ; `contraint` faux = aucune regle, donc aucun filtre. */
export interface LienBloc {
  niveau: Niveau;
  contraint: boolean;
  rows: LienRow[];
}

/**
 * Administration des categories de biens : les niveaux (Famille, Genre...) se reordonnent, s'inserent et se desactivent
 * librement, car les liens de compatibilite relient des VALEURS et jamais des niveaux voisins.
 */
@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class Categories implements OnInit {
  private readonly api = inject(CategoriesService);
  private readonly alerts = inject(AlertFrontStore);
  private readonly permissions = inject(PermissionsStore);

  readonly canCreate = computed(() => this.permissions.can('ENVIRONMENT-CREATE'));
  readonly canUpdate = computed(() => this.permissions.can('ENVIRONMENT-UPDATE'));
  readonly canDelete = computed(() => this.permissions.can('ENVIRONMENT-DELETE'));

  readonly niveaux = signal<Niveau[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly selected = computed(() => this.niveaux().find((n) => n.id === this.selectedId()) ?? null);
  readonly valeurs = signal<Valeur[]>([]);

  // Formulaires d'ajout
  newNiveau = { code: '', libelle: '', after: 'end', obligatoire: true };
  newValeur = { code: '', libelle: '' };

  // Compatibilites : une valeur du niveau choisi, un autre niveau, et les valeurs de celui-ci a cocher.
  readonly compatValeurId = signal<string>('');
  readonly compatNiveauId = signal<string>('');
  readonly compatTargets = signal<Valeur[]>([]);
  readonly compatChecked = signal<ReadonlySet<string>>(new Set());
  /** Vue d'ensemble des liens existants, un bloc par autre niveau. */
  readonly overview = signal<LienBloc[]>([]);
  readonly otherNiveaux = computed(() => this.niveaux().filter((n) => n.id !== this.selectedId()));

  editingValeurId = signal<string | null>(null);
  editingLibelle = '';

  ngOnInit() {
    this.loadNiveaux();
  }

  private fail(e: unknown, fallback: string) {
    this.alerts.error(errorMessage(e, fallback), 5000);
  }

  loadNiveaux(keepSelection = true) {
    this.api.niveaux().subscribe({
      next: (r) => {
        this.niveaux.set(r.data);
        const current = this.selectedId();
        if (!keepSelection || !r.data.some((n) => n.id === current)) {
          this.select(r.data[0]?.id ?? null);
        } else {
          this.loadOverview();
        }
      },
      error: (e) => this.fail(e, 'Niveaux indisponibles'),
    });
  }

  select(id: string | null) {
    this.selectedId.set(id);
    this.valeurs.set([]);
    this.overview.set([]);
    this.resetCompat();
    this.editingValeurId.set(null);
    if (id) this.loadValeurs(id);
  }

  loadValeurs(niveauId: string) {
    this.api.valeurs(niveauId).subscribe({
      next: (r) => {
        this.valeurs.set(r.data.content);
        this.loadOverview();
      },
      error: (e) => this.fail(e, 'Valeurs indisponibles'),
    });
  }

  /** Lit, pour chaque autre niveau, les valeurs et les liens, et range les liens par valeur du niveau choisi. */
  private loadOverview() {
    const selectedId = this.selectedId();
    const own = this.valeurs();
    const others = this.niveaux().filter((n) => n.id !== selectedId);
    if (!selectedId || others.length === 0) {
      this.overview.set([]);
      return;
    }
    forkJoin(
      others.map((o) => forkJoin({ valeurs: this.api.valeurs(o.id), regles: this.api.rules(selectedId, o.id) }))
    ).subscribe({
      next: (results) => {
        const ownIds = new Set(own.map((v) => v.id));
        this.overview.set(
          results.map((res, i) => {
            const targets = new Map(res.valeurs.data.content.map((t) => [t.id, t]));
            const linked = new Map<string, Valeur[]>();
            res.regles.data.forEach((rule) => {
              const mineIsA = ownIds.has(rule.valeurAId);
              const mine = mineIsA ? rule.valeurAId : rule.valeurBId;
              const target = targets.get(mineIsA ? rule.valeurBId : rule.valeurAId);
              if (target) linked.set(mine, [...(linked.get(mine) ?? []), target]);
            });
            return {
              niveau: others[i],
              contraint: res.regles.data.length > 0,
              rows: own.map((v) => ({
                valeur: v,
                liens: (linked.get(v.id) ?? []).sort((a, b) => a.libelle.localeCompare(b.libelle)),
              })),
            };
          })
        );
      },
      error: (e) => this.fail(e, "Vue d'ensemble des liens indisponible"),
    });
  }

  /** Depuis la vue d'ensemble : prepare l'editeur sur cette valeur et ce niveau. */
  editLink(valeurId: string, niveauId: string) {
    this.compatValeurId.set(valeurId);
    this.compatNiveauId.set(niveauId);
    this.refreshCompat();
    setTimeout(() => document.getElementById('compat-editor')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  // ---- niveaux
  move(index: number, delta: -1 | 1) {
    const ids = this.niveaux().map((n) => n.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    this.api.reorder(ids).subscribe({
      next: (r) => this.niveaux.set(r.data),
      error: (e) => this.fail(e, 'Réordonnancement impossible'),
    });
  }

  addNiveau() {
    const { code, libelle, after, obligatoire } = this.newNiveau;
    if (!code.trim() || !libelle.trim()) return;
    const list = this.niveaux();
    const position = after === 'end' ? undefined : list.findIndex((n) => n.id === after) + 1;
    this.api.createNiveau({ code: code.trim(), libelle: libelle.trim(), position, obligatoire }).subscribe({
      next: (r) => {
        this.alerts.success(r.message ?? 'Niveau créé', 2000);
        this.newNiveau = { code: '', libelle: '', after: 'end', obligatoire: true };
        this.loadNiveaux();
      },
      error: (e) => this.fail(e, 'Création impossible'),
    });
  }

  toggleNiveau(n: Niveau) {
    this.api.updateNiveau(n, { actif: !n.actif }).subscribe({
      next: () => this.loadNiveaux(),
      error: (e) => this.fail(e, 'Modification impossible'),
    });
  }

  deleteNiveau(n: Niveau) {
    if (!confirm(`Supprimer le niveau « ${n.libelle} » ?`)) return;
    this.api.deleteNiveau(n.id).subscribe({
      next: () => {
        this.alerts.success('Niveau supprimé', 2000);
        this.loadNiveaux(false);
      },
      error: (e) => this.fail(e, 'Suppression impossible'),
    });
  }

  // ---- valeurs
  addValeur() {
    const n = this.selected();
    const { code, libelle } = this.newValeur;
    if (!n || !code.trim() || !libelle.trim()) return;
    this.api.createValeur({ niveauId: n.id, code: code.trim(), libelle: libelle.trim() }).subscribe({
      next: (r) => {
        this.alerts.success(r.message ?? 'Valeur créée', 2000);
        this.newValeur = { code: '', libelle: '' };
        this.loadValeurs(n.id);
        this.loadNiveaux();
      },
      error: (e) => this.fail(e, 'Création impossible'),
    });
  }

  toggleValeur(v: Valeur) {
    this.api.updateValeur(v, { actif: !v.actif }).subscribe({
      next: () => this.loadValeurs(v.niveauId),
      error: (e) => this.fail(e, 'Modification impossible'),
    });
  }

  startEdit(v: Valeur) {
    this.editingValeurId.set(v.id);
    this.editingLibelle = v.libelle;
  }

  saveEdit(v: Valeur) {
    const libelle = this.editingLibelle.trim();
    if (!libelle) return;
    this.api.updateValeur(v, { libelle }).subscribe({
      next: () => {
        this.editingValeurId.set(null);
        this.loadValeurs(v.niveauId);
      },
      error: (e) => this.fail(e, 'Modification impossible'),
    });
  }

  // ---- compatibilites
  private resetCompat() {
    this.compatValeurId.set('');
    this.compatNiveauId.set('');
    this.compatTargets.set([]);
    this.compatChecked.set(new Set());
  }

  chooseCompatValeur(id: string) {
    this.compatValeurId.set(id);
    this.refreshCompat();
  }

  chooseCompatNiveau(id: string) {
    this.compatNiveauId.set(id);
    this.refreshCompat();
  }

  private refreshCompat() {
    const valeurId = this.compatValeurId();
    const niveauId = this.compatNiveauId();
    this.compatTargets.set([]);
    this.compatChecked.set(new Set());
    if (!valeurId || !niveauId) return;
    this.api.valeurs(niveauId).subscribe({
      next: (r) => this.compatTargets.set(r.data.content),
      error: (e) => this.fail(e, 'Valeurs indisponibles'),
    });
    this.api.links(valeurId, niveauId).subscribe({
      next: (r) => this.compatChecked.set(new Set(r.data.map((v) => v.id))),
      error: (e) => this.fail(e, 'Compatibilités indisponibles'),
    });
  }

  toggleCompat(id: string) {
    this.compatChecked.update((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  saveCompat() {
    const valeurId = this.compatValeurId();
    const niveauId = this.compatNiveauId();
    if (!valeurId || !niveauId) return;
    this.api.replaceLinks(valeurId, niveauId, [...this.compatChecked()]).subscribe({
      next: (r) => {
        this.compatChecked.set(new Set(r.data.map((v) => v.id)));
        this.alerts.success('Compatibilités enregistrées', 2000);
        this.loadOverview();
      },
      error: (e) => this.fail(e, 'Enregistrement impossible'),
    });
  }
}
