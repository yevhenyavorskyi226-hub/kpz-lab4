// Production-збірка: клієнт і API розміщують на одному джерелі (reverse proxy),
// тому адреса API відносна. Тут лише публічні налаштування — жодних секретів:
// kpz-spa є публічним клієнтом Keycloak (Authorization Code + PKCE, без client secret).
export const environment = {
  production: true,
  apiUrl: '/api/v1',
  auth: {
    issuer: 'http://localhost:8080/realms/kpz',
    clientId: 'kpz-spa',
  },
};
