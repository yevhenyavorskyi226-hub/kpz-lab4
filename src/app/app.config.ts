import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeUk from '@angular/common/locales/uk';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/http/auth-interceptor';
import { errorInterceptor } from './core/http/error-interceptor';

// Українська локаль для DatePipe / CurrencyPipe: «15.12.2026», «1 200,00 ₴».
registerLocaleData(localeUk);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: параметри маршруту й дані resolver-а надходять у input() компонентів.
    provideRouter(routes, withComponentInputBinding()),
    // Перехоплювачі виконуються в порядку переліку: спершу додається маркер, потім обробляються помилки.
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    { provide: LOCALE_ID, useValue: 'uk' },
  ],
};
