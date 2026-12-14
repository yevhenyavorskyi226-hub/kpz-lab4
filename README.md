# Kpz.Lab4 — Field Service CRM (Angular)

Лабораторна №4 з КПЗ: клієнтський SPA на Angular 22 для варіанта 27 «CRM для виїзного сервісу».
Працює з REST API лабораторної №3 (`../Kpz.Lab3`), вхід — через Keycloak (Authorization Code + PKCE).

## Структура

```
src/
  environments/          apiUrl і налаштування OIDC (лише публічні значення)
  proxy.conf.json        /api → http://localhost:5080 (API лаб. 3) під час ng serve
  testing/               підміна AuthService для unit-тестів
  app/
    core/                auth (сервіс, guards, директива HasRole), http (interceptors, ProblemDetails),
                         reference (довідники API), notifications, forms (canDeactivate), layout
    shared/              presentational: LoadState, Pager, StatusBadge, ConfirmDialog, RequestLabelPipe
    features/
      requests/          список, деталі, форма, панель робіт, resolver, API-сервіс, маршрути (lazy)
      schedule/          календар майстрів (lazy)
      auth/              вхід і обробка повернення з Keycloak
      errors/            403 і 404
docs/                    вивід ng version / generate / test / build / lint, перевірка bundle на секрети
```

## Запуск

1. Бекенд лабораторної №3: SQL Server (`docker start kpz-sql`), Keycloak (`../Kpz.Lab3/keycloak/start.sh`)
   і API (`cd ../Kpz.Lab3/Kpz.Lab3.Api && dotnet run` → http://localhost:5080).
   У realm `kpz` додано публічний клієнт `kpz-spa` (redirect `http://localhost:4200/auth/callback`).
2. Клієнт (Node.js ^22.22.3 або ^24.15):
   ```bash
   npm install
   npm start          # ng serve → http://localhost:4200
   ```
3. Перевірки:
   ```bash
   npm test -- --watch=false   # Vitest, 36 тестів
   npx ng lint                 # angular-eslint (flat config)
   npm run build               # production-збірка → dist/field-service-crm
   ```

Тестові користувачі — ті самі, що в лабораторній №3 (`dispatcher1`, `tech1`, `tech2`, `admin1`).
