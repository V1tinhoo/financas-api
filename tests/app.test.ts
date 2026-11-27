import { describe, expect, it } from 'vitest';
import { api } from './helpers';

describe('app', () => {
  it('GET /health', async () => {
    const res = await api().get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('404 para rota inexistente', async () => {
    const res = await api().get('/nao-existe');
    expect(res.status).toBe(404);
  });

  it('400 para JSON malformado', async () => {
    const res = await api()
      .post('/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
  });
});
