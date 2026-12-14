// ng serve: запити на /api проксіюються на API лабораторної №3 (src/proxy.conf.json),
// тож для браузера вони йдуть на те саме джерело, що й застосунок, і CORS не потрібен.
export const environment = {
  production: false,
  apiUrl: '/api/v1',
  auth: {
    issuer: 'http://localhost:8080/realms/kpz',
    clientId: 'kpz-spa',
  },
};
