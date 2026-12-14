import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, switchMap } from 'rxjs';
import { PermissionsStore } from '../../auth/permissions.store';
import { ApiResponse, errorMessage } from '../../interfaces/PageableResponse';
import { Niveau, Valeur } from '../../Models/Environnement/Categorie';
import { Bien, BienForm, ETAT_LABELS, EtatBien, STATUT_LABELS } from '../../Models/Patrimoine/Bien';
import { BiensService } from '../../services/BiensService';
import { CategoriesService } from '../../services/CategoriesService';
import { ModalComponent } from '../../shared/modal/modal.component';
import { AlertFrontStore } from '../../store/front-alerts.store';

/** Statuts dans lesquels la fiche se modifie (EN_VALIDATION et ARCHIVE sont verrouilles). */
const EDITABLE = ['BROUILLON', 'REJETE', 'VALIDE'];

const num = (v: string | number | null | undefined): number | null =>
  v === '' || v === null || v === undefined ? null : Number(v);
const text = (v: string | null | undefined): string | null => (v && v.trim() ? v.trim() : null);

/**
 * Fiche d'un bien : consultation, creation, modification et boutons du workflow
 * (soumettre, valider, rejeter, archiver), chacun selon le statut du bien ET les droits de l'utilisateur.
 */
@Component({
  selector: 'app-bien-form',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent],
  templateUrl: './bien-form.component.html',
  styleUrl: './bien-form.component.scss',
})
export class BienFormComponent implements OnInit {
  /** Bien ouvert ; null pour une creation. */
  @Input() bien: Bien | null = null;
  @Output() cancel = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(BiensService);
  private readonly categories = inject(CategoriesService);
  private readonly permissions = inject(PermissionsStore);
  private readonly alerts = inject(AlertFrontStore);

  readonly etats = Object.entries(ETAT_LABELS) as [EtatBien, string][];
  readonly statutLabels = STATUT_LABELS;

  readonly niveaux = signal<Niveau[]>([]);
  /** Valeur choisie par niveau (id du niveau -> id de la valeur, '' si aucune). */
  readonly selection = signal<Record<string, string>>({});
  /** Valeurs proposees par niveau, filtrees par les regles de compatibilite. */
  readonly options = signal<Record<string, Valeur[]>>({});
  readonly parents = signal<Bien[]>([]);

  readonly current = signal<Bien | null>(null);
  readonly busy = signal(false);
  readonly rejecting = signal(false);
  readonly motif = signal('');

  readonly editable = computed(() => {
    const b = this.current();
    if (!b) return this.permissions.can('PATRIMOINE-CREATE');
    return this.permissions.can('PATRIMOINE-UPDATE') && EDITABLE.includes(b.statut);
  });
  readonly canSubmit = computed(() => {
    const b = this.current();
    return (
      !!b && this.permissions.can('PATRIMOINE-UPDATE') && ['BROUILLON', 'REJETE'].includes(b.statut)
    );
  });
  readonly canDecide = computed(
    () => this.current()?.statut === 'EN_VALIDATION' && this.permissions.can('PATRIMOINE-VALIDATE'),
  );
  readonly canArchive = computed(
    () => this.current()?.statut === 'VALIDE' && this.permissions.can('PATRIMOINE-DELETE'),
  );

  readonly form = this.fb.nonNullable.group({
    designation: ['', [Validators.required, Validators.maxLength(200)]],
    parentId: [''],
    etat: [''],
    entiteGestionnaire: [''],
    consistance: [''],
    proprietaire: [''],
    adresse: [''],
    ville: [''],
    region: [''],
    pays: [''],
    latitude: ['', [Validators.min(-90), Validators.max(90)]],
    longitude: ['', [Validators.min(-180), Validators.max(180)]],
    superficie: ['', [Validators.min(0)]],
    valeurComptable: ['', [Validators.min(0)]],
  });

  ngOnInit() {
    const b = this.bien;
    this.current.set(b);
    if (b) this.fill(b);
    if (!this.editable()) this.form.disable();

    this.service.list({ size: 200, sortBy: 'designation' }).subscribe({
      next: (r) =>
        this.parents.set(r.data.content.filter((p) => p.id !== b?.id && p.statut !== 'ARCHIVE')),
      error: () => this.alerts.error('Liste des biens parents indisponible', 3000),
    });
    this.categories.niveaux().subscribe({
      next: (r) => {
        const actifs = r.data
          .filter((n) => n.actif)
          .sort((a, c) => a.ordreAffichage - c.ordreAffichage);
        this.niveaux.set(actifs);
        const initial: Record<string, string> = {};
        (b?.categories ?? []).forEach((c) => (initial[c.niveauId] = c.valeurId));
        this.selection.set(initial);
        this.reloadOptions();
      },
      error: () => this.alerts.error('Catégories indisponibles', 3000),
    });
  }

  private fill(b: Bien) {
    this.form.patchValue({
      designation: b.designation,
      parentId: b.parentId ?? '',
      etat: b.etat ?? '',
      entiteGestionnaire: b.entiteGestionnaire ?? '',
      consistance: b.consistance ?? '',
      proprietaire: b.proprietaire ?? '',
      adresse: b.adresse ?? '',
      ville: b.ville ?? '',
      region: b.region ?? '',
      pays: b.pays ?? '',
      latitude: b.latitude?.toString() ?? '',
      longitude: b.longitude?.toString() ?? '',
      superficie: b.superficie?.toString() ?? '',
      valeurComptable: b.valeurComptable?.toString() ?? '',
    });
  }

  /** Pour chaque niveau : les valeurs compatibles avec les choix faits dans les AUTRES niveaux. */
  private reloadOptions() {
    const sel = this.selection();
    this.niveaux().forEach((n) => {
      const others = Object.entries(sel)
        .filter(([niveauId, valeurId]) => niveauId !== n.id && valeurId)
        .map(([, valeurId]) => valeurId);
      this.service.options(n.id, others).subscribe({
        next: (r) => this.options.update((o) => ({ ...o, [n.id]: r.data })),
        error: () => this.alerts.error(`Valeurs de « ${n.libelle} » indisponibles`, 3000),
      });
    });
  }

  choose(niveauId: string, valeurId: string) {
    this.selection.update((s) => ({ ...s, [niveauId]: valeurId }));
    this.reloadOptions();
  }

  chosen(niveauId: string): string {
    return this.selection()[niveauId] ?? '';
  }

  private payload(): BienForm {
    const v = this.form.getRawValue();
    return {
      designation: v.designation.trim(),
      parentId: v.parentId || null,
      etat: (v.etat as EtatBien) || null,
      entiteGestionnaire: text(v.entiteGestionnaire),
      consistance: text(v.consistance),
      proprietaire: text(v.proprietaire),
      adresse: text(v.adresse),
      ville: text(v.ville),
      region: text(v.region),
      pays: text(v.pays),
      latitude: num(v.latitude),
      longitude: num(v.longitude),
      superficie: num(v.superficie),
      valeurComptable: num(v.valeurComptable),
      valeurIds: Object.values(this.selection()).filter(Boolean),
    };
  }

  private run(request: Observable<ApiResponse<Bien>>, done: string, closeAfter = true) {
    this.busy.set(true);
    request.subscribe({
      next: (r) => {
        this.busy.set(false);
        this.alerts.success(done, 2000);
        if (closeAfter) {
          this.saved.emit();
        } else {
          this.current.set(r.data);
        }
      },
      error: (e) => {
        this.busy.set(false);
        this.alerts.error(errorMessage(e, 'Action impossible'), 5000);
      },
    });
  }

  private invalid(): boolean {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return true;
    }
    return false;
  }

  save() {
    if (this.busy() || !this.editable() || this.invalid()) return;
    const b = this.current();
    this.run(
      b ? this.service.update(b.id, this.payload()) : this.service.create(this.payload()),
      b ? 'Bien enregistré' : 'Bien créé en brouillon',
    );
  }

  /** Enregistre d'abord les modifications en cours, puis soumet la fiche a la validation. */
  submit() {
    const b = this.current();
    if (!b || this.busy() || this.invalid()) return;
    const request = this.editable()
      ? this.service.update(b.id, this.payload()).pipe(switchMap(() => this.service.submit(b.id)))
      : this.service.submit(b.id);
    this.run(request, 'Bien soumis à validation');
  }

  validate() {
    const b = this.current();
    if (b && !this.busy()) this.run(this.service.validate(b.id), 'Bien validé');
  }

  reject() {
    const b = this.current();
    const motif = this.motif().trim();
    if (!b || this.busy()) return;
    if (!motif) {
      this.alerts.error('Le motif du rejet est obligatoire', 3000);
      return;
    }
    this.run(this.service.reject(b.id, motif), 'Bien rejeté');
  }

  archive() {
    const b = this.current();
    if (b && !this.busy()) this.run(this.service.archive(b.id), 'Bien archivé');
  }

  title(): string {
    const b = this.current();
    if (!b) return 'Nouveau bien';
    return this.editable() ? 'Modifier le bien' : 'Consulter le bien';
  }
}
