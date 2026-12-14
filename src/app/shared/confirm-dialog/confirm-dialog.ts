import { Component, ElementRef, input, output, viewChild } from '@angular/core';

/**
 * Діалог підтвердження на нативному <dialog>: showModal() сам утримує фокус усередині,
 * закривається клавішею Esc і повертає фокус на елемент, з якого його відкрили.
 */
@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.css',
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly confirmText = input('Підтвердити');
  readonly danger = input(false);
  readonly confirmed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  close(): void {
    this.dialog().nativeElement.close();
  }

  confirm(): void {
    this.close();
    this.confirmed.emit();
  }
}
