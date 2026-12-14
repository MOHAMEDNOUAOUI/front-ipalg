import { Component, EventEmitter, Input, OnInit, Output, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../../../../interfaces/PageableResponse';
import { Permission, Profil } from '../../../../../Models/Environnement/Profil';
import { ProfileService } from '../../../../../services/Profiles/profile-service';
import { ModalComponent } from '../../../../../shared/modal/modal.component';
import { AlertFrontStore } from '../../../../../store/front-alerts.store';

/** Creation ou modification d'un profil : informations et permissions cochees par module. */
@Component({
  selector: 'app-profil-form',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent],
  templateUrl: './profil-form.component.html',
  styleUrl: './profil-form.component.scss',
})
export class ProfilFormComponent implements OnInit {
  /** Profil a modifier ; absent : creation. */
  @Input() profil: Profil | null = null;
  @Output() cancel = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProfileService);
  private readonly alerts = inject(AlertFrontStore);

  readonly catalogue = signal<Permission[]>([]);
  readonly selected = signal<ReadonlySet<string>>(new Set());
  readonly saving = signal(false);

  /** Permissions regroupees par module, pour les cocher ensemble. */
  readonly modules = computed(() => {
    const byModule = new Map<string, Permission[]>();
    for (const p of this.catalogue()) {
      byModule.set(p.module, [...(byModule.get(p.module) ?? []), p]);
    }
    return [...byModule.entries()].map(([module, permissions]) => ({ module, permissions }));
  });

  readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{1,50}$/)]],
    libelle: ['', [Validators.required, Validators.maxLength(150)]],
    description: [''],
    actif: [true],
  });

  get editing() {
    return this.profil !== null;
  }

  ngOnInit() {
    this.service.permissions().subscribe({
      next: (r) => this.catalogue.set(r.data),
      error: (e) => this.alerts.error(errorMessage(e, 'Catalogue des permissions indisponible'), 4000),
    });
    const p = this.profil;
    if (p) {
      this.form.patchValue({ code: p.code, libelle: p.libelle, description: p.description ?? '', actif: p.actif });
      this.form.controls.code.disable();
      // La liste ne contient pas les permissions : on lit le detail.
      this.service.get(p.id).subscribe({
        next: (r) => this.selected.set(new Set(r.data.permissions)),
        error: (e) => this.alerts.error(errorMessage(e, 'Profil introuvable'), 4000),
      });
    }
  }

  isChecked(code: string) {
    return this.selected().has(code);
  }

  toggle(code: string) {
    this.selected.update((s) => {
      const next = new Set(s);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });
  }

  moduleAllChecked(permissions: Permission[]) {
    return permissions.every((p) => this.selected().has(p.code));
  }

  toggleModule(permissions: Permission[]) {
    const all = this.moduleAllChecked(permissions);
    this.selected.update((s) => {
      const next = new Set(s);
      permissions.forEach((p) => (all ? next.delete(p.code) : next.add(p.code)));
      return next;
    });
  }

  save() {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const permissions = [...this.selected()];
    this.saving.set(true);
    const request = this.profil
      ? this.service.update(this.profil.id, { libelle: v.libelle, description: v.description, actif: v.actif, permissions })
      : this.service.create({ code: v.code, libelle: v.libelle, description: v.description, permissions });
    request.subscribe({
      next: (r) => {
        this.alerts.success(r.message ?? 'Profil enregistré', 2000);
        this.saving.set(false);
        this.saved.emit();
      },
      error: (e) => {
        this.alerts.error(errorMessage(e, 'Enregistrement impossible'), 4000);
        this.saving.set(false);
      },
    });
  }
}
