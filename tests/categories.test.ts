import { describe, expect, it } from 'vitest';
import { Prisma } from '@prisma/client';
import { api, authHeader, CATEGORY_ID, makeCategory, prismaMock, USER_ID } from './helpers';

describe('/categories', () => {
  it('exige autenticação', async () => {
    const res = await api().get('/categories');
    expect(res.status).toBe(401);
  });

  it('lista categorias do usuário filtrando por tipo', async () => {
    prismaMock.category.findMany.mockResolvedValue([makeCategory()]);

    const res = await api().get('/categories?type=EXPENSE').set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(prismaMock.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: USER_ID, type: 'EXPENSE' } }),
    );
  });

  it('rejeita tipo inválido no filtro', async () => {
    const res = await api().get('/categories?type=FOO').set(authHeader());
    expect(res.status).toBe(422);
  });

  it('cria categoria', async () => {
    prismaMock.category.create.mockResolvedValue(makeCategory({ name: 'Pets' }));

    const res = await api().post('/categories').set(authHeader()).send({ name: 'Pets', type: 'EXPENSE' });

    expect(res.status).toBe(201);
    expect(prismaMock.category.create).toHaveBeenCalledWith({
      data: { name: 'Pets', type: 'EXPENSE', userId: USER_ID },
    });
  });

  it('retorna 409 para categoria duplicada', async () => {
    prismaMock.category.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint', { code: 'P2002', clientVersion: 'x' }),
    );

    const res = await api().post('/categories').set(authHeader()).send({ name: 'Pets', type: 'EXPENSE' });

    expect(res.status).toBe(409);
  });

  it('retorna 404 ao buscar categoria de outro usuário', async () => {
    prismaMock.category.findFirst.mockResolvedValue(null);

    const res = await api().get(`/categories/${CATEGORY_ID}`).set(authHeader());

    expect(res.status).toBe(404);
    expect(prismaMock.category.findFirst).toHaveBeenCalledWith({ where: { id: CATEGORY_ID, userId: USER_ID } });
  });

  it('retorna 422 para ID que não é UUID', async () => {
    const res = await api().get('/categories/abc').set(authHeader());
    expect(res.status).toBe(422);
  });

  it('atualiza categoria própria', async () => {
    prismaMock.category.findFirst.mockResolvedValue(makeCategory());
    prismaMock.category.update.mockResolvedValue(makeCategory({ name: 'Comida' }));

    const res = await api().patch(`/categories/${CATEGORY_ID}`).set(authHeader()).send({ name: 'Comida' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Comida');
  });

  it('rejeita PATCH vazio', async () => {
    const res = await api().patch(`/categories/${CATEGORY_ID}`).set(authHeader()).send({});
    expect(res.status).toBe(422);
  });

  it('remove categoria própria', async () => {
    prismaMock.category.findFirst.mockResolvedValue(makeCategory());
    prismaMock.category.delete.mockResolvedValue(makeCategory());

    const res = await api().delete(`/categories/${CATEGORY_ID}`).set(authHeader());

    expect(res.status).toBe(204);
    expect(prismaMock.category.delete).toHaveBeenCalledWith({ where: { id: CATEGORY_ID } });
  });
});
