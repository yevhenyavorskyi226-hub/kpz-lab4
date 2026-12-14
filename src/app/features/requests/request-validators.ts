import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { todayIso } from '../../shared/dates';

/** Мінімальна довжина без пробілів на краях: «     » не вважається описом. */
export function minTrimmedLength(min: number): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const length = (control.value ?? '').trim().length;
    return length > 0 && length < min ? { minTrimmedLength: { requiredLength: min, actualLength: length } } : null;
  };
}

/** Дата виїзду (yyyy-MM-dd) не раніше сьогодні. Той самий інваріант перевіряє API. */
export function notInPast(today: () => string = todayIso): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null =>
    control.value && control.value < today() ? { notInPast: true } : null;
}

/** Валідатор групи: кінець часового вікна пізніше за початок ("HH:mm" порівнюються як рядки). */
export const slotOrder: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const start = group.get('slotStart')?.value as string | undefined;
  const end = group.get('slotEnd')?.value as string | undefined;
  return start && end && end <= start ? { slotOrder: true } : null;
};
