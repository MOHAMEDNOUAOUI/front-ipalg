import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Fenetre modale : titre, corps (contenu projete) et pied (slot `footer`). */
@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    <div class="black-screen" (mousedown)="backdrop($event)">
      <div class="modal-container" role="dialog" aria-modal="true" [attr.aria-label]="title" [style.width]="width">
        <div class="modal-topper">
          <i class="pi" [class]="icon"></i>
          <button type="button" class="close" aria-label="Fermer" (click)="closed.emit()">
            <i class="pi pi-times"></i>
          </button>
        </div>
        <div class="modal-header">
          <h3>{{ title }}</h3>
          @if (subtitle) {
          <p>{{ subtitle }}</p>
          }
        </div>
        <div class="modal-body"><ng-content /></div>
        <div class="modal-footer"><ng-content select="[footer]" /></div>
      </div>
    </div>
  `,
  styleUrl: './modal.component.scss',
})
export class ModalComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() icon = 'pi-user';
  @Input() width = 'min(32rem, 92vw)';
  @Output() closed = new EventEmitter<void>();

  backdrop(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('black-screen')) this.closed.emit();
  }
}
