import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PButtonComponent, Severity } from '../../shared/p-button/p-button.component';
import { ModalComponent } from '../../shared/modal/modal.component';
import { Utilisateur } from '../../Models/Utilisateur/Utilisateurs';
import { Profil } from '../../Models/Environnement/Profil';
import { ProfileService } from '../../services/Profiles/profile-service';
import { UtilisateurForm, UtilisateursService } from '../../services/UtilisateursService';
import { AlertFrontStore } from '../../store/front-alerts.store';
import { errorMessage } from '../../interfaces/PageableResponse';

/** Creation ou modification d'un utilisateur (modification quand `user` est fourni). */
@Component({
  selector: 'app-utilisateur-create',
  standalone: true,
  imports: [PButtonComponent, ReactiveFormsModule, ModalComponent],
  templateUrl: './utilisateur-create.component.html',
  styleUrl: './utilisateur-create.component.scss',
})
export class UtilisateurCreateComponent implements OnInit {
  severity = Severity;
  @Input() user: Utilisateur | null = null;
  @Output() cancel = new EventEmitter<boolean>(false);
  @Output() saved = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(UtilisateursService);
  private readonly profils = inject(ProfileService);
  private readonly alerts = inject(AlertFrontStore);

  readonly profilOptions = signal<Profil[]>([]);
  readonly saving = signal(false);
  readonly statuses = ['ACTIVE', 'INACTIVE', 'LOCKED', 'PENDING'];

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._@-]{1,100}$/)]],
    firstName: [''],
    lastName: [''],
    email: ['', [Validators.email]],
    phone: [''],
    status: ['ACTIVE'],
    profilId: [''],
  });

  get editing() {
    return this.user !== null;
  }

  ngOnInit() {
    this.profils.list({ size: 200, sortBy: 'libelle' }).subscribe({
      next: (r) => this.profilOptions.set(r.data.content.filter((p) => p.actif)),
      error: () => this.alerts.error('Liste des profils indisponible', 3000),
    });
    const u = this.user;
    if (u) {
      this.form.patchValue({
        username: u.username ?? '',
        firstName: u.firstName ?? '',
        lastName: u.lastName ?? '',
        email: u.email ?? '',
        phone: u.phone ?? '',
        status: u.status ?? 'ACTIVE',
        profilId: u.profile?.id ?? '',
      });
      // Le nom d'utilisateur ne change jamais.
      this.form.controls.username.disable();
    }
  }

  canceling() {
    this.cancel.emit(true);
  }

  save() {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: UtilisateurForm = {
      firstName: v.firstName,
      lastName: v.lastName,
      email: v.email,
      phone: v.phone,
      status: v.status,
      profilId: v.profilId || null,
    };
    this.saving.set(true);
    const request = this.user
      ? this.service.update(this.user.id!, body)
      : this.service.create({ ...body, username: v.username });
    request.subscribe({
      next: (r) => {
        this.alerts.success(r.message ?? 'Utilisateur enregistré', 2000);
        this.saving.set(false);
        this.saved.emit();
      },
      error: (e) => {
        this.alerts.error(errorMessage(e, "Enregistrement impossible"), 4000);
        this.saving.set(false);
      },
    });
  }
}
