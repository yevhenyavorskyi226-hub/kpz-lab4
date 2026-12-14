import { CanDeactivateFn } from '@angular/router';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** Попереджає про незбережені зміни у формі перед переходом на іншу сторінку. */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = component =>
  !component.hasUnsavedChanges() || confirm('У формі є незбережені зміни. Залишити сторінку?');
