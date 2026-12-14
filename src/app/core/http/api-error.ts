import { HttpErrorResponse } from '@angular/common/http';

/** Тіло помилки API лабораторної №3 (ProblemDetails, RFC 9457). */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  /** Лише для 400: помилки валідації за назвами полів (FullName, $.scheduledDate тощо). */
  errors?: Record<string, string[]>;
}

export function readProblem(error: unknown): ProblemDetails {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    return error.error as ProblemDetails;
  }
  return {};
}

/** Зрозуміле користувачу повідомлення про помилку HTTP-запиту. */
export function describeHttpError(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }
  if (error.status === 0) {
    return 'Сервер недоступний. Перевірте з’єднання й повторіть спробу.';
  }
  if (error.status === 403) {
    return 'Недостатньо прав для цієї дії.';
  }
  const problem = readProblem(error);
  // Для 400 зміст — у errors, а title там загальний ("One or more validation errors occurred.").
  const firstErrors = Object.values(problem.errors ?? {}).map(messages => messages[0]);
  if (firstErrors.length > 0) {
    return firstErrors.join(' ');
  }
  return problem.detail ?? problem.title ?? fallback;
}

/**
 * Назва поля форми для ключа з ValidationProblemDetails:
 * "Description" → "description", "$.scheduledDate" → "scheduledDate".
 */
export function toFieldName(key: string): string {
  const name = key.replace(/^\$\./, '');
  return name.charAt(0).toLowerCase() + name.slice(1);
}
