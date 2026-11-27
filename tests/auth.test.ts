import { describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { api, authHeader, prismaMock, USER_ID } from './helpers';

const user = {
  id: USER_ID,
  name: 'Victor',
  email: 'victor@example.com',
  createdAt: new Date(),
};

describe('POST /auth/register', () => {
  it('cria usuário com categorias padrão e retorna token', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue(user as never);

    const res = await api()
      .post('/auth/register')
      .send({ name: 'Victor', email: 'VICTOR@example.com ', password: 'senhaforte123' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('victor@example.com');
    expect(res.body.token).toEqual(expect.any(String));
    expect(jwt.decode(res.body.token)?.sub).toBe(USER_ID);

    const data = prismaMock.user.create.mock.calls[0][0].data as any;
    expect(data.email).toBe('victor@example.com');
    expect(data.passwordHash).not.toBe('senhaforte123');
    expect(await bcrypt.compare('senhaforte123', data.passwordHash)).toBe(true);
    expect(data.categories.create.length).toBeGreaterThan(0);
  });

  it('retorna 409 se o e-mail já existe', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...user, passwordHash: 'x', updatedAt: new Date() });

    const res = await api()
      .post('/auth/register')
      .send({ name: 'Victor', email: 'victor@example.com', password: 'senhaforte123' });

    expect(res.status).toBe(409);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });

  it('retorna 422 com dados inválidos', async () => {
    const res = await api().post('/auth/register').send({ name: 'V', email: 'invalido', password: '123' });

    expect(res.status).toBe(422);
    expect(res.body.details).toHaveProperty('name');
    expect(res.body.details).toHaveProperty('email');
    expect(res.body.details).toHaveProperty('password');
  });
});

describe('POST /auth/login', () => {
  it('autentica com credenciais válidas', async () => {
    const passwordHash = await bcrypt.hash('senhaforte123', 4);
    prismaMock.user.findUnique.mockResolvedValue({ ...user, passwordHash, updatedAt: new Date() });

    const res = await api().post('/auth/login').send({ email: 'victor@example.com', password: 'senhaforte123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('retorna 401 com senha errada', async () => {
    const passwordHash = await bcrypt.hash('senhaforte123', 4);
    prismaMock.user.findUnique.mockResolvedValue({ ...user, passwordHash, updatedAt: new Date() });

    const res = await api().post('/auth/login').send({ email: 'victor@example.com', password: 'errada' });

    expect(res.status).toBe(401);
  });

  it('retorna 401 se o usuário não existe', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    const res = await api().post('/auth/login').send({ email: 'ninguem@example.com', password: 'qualquer' });

    expect(res.status).toBe(401);
  });
});

describe('GET /auth/me', () => {
  it('retorna o usuário autenticado', async () => {
    prismaMock.user.findUnique.mockResolvedValue(user as never);

    const res = await api().get('/auth/me').set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(USER_ID);
  });

  it('retorna 401 sem token', async () => {
    const res = await api().get('/auth/me');
    expect(res.status).toBe(401);
  });

  it('retorna 401 com token inválido', async () => {
    const res = await api().get('/auth/me').set({ Authorization: 'Bearer token.invalido.aqui' });
    expect(res.status).toBe(401);
  });

  it('retorna 401 com token assinado por outro segredo', async () => {
    const forged = jwt.sign({}, 'outro-segredo-qualquer-123', { subject: USER_ID });
    const res = await api().get('/auth/me').set({ Authorization: `Bearer ${forged}` });
    expect(res.status).toBe(401);
  });
});
