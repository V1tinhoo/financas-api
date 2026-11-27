import { describe, expect, it } from 'vitest';
import {
  api,
  authHeader,
  CATEGORY_ID,
  makeCategory,
  makeTransaction,
  prismaMock,
  TRANSACTION_ID,
  USER_ID,
} from './helpers';

const validBody = {
  description: 'Mercado',
  amount: 150.75,
  type: 'EXPENSE',
  date: '2026-11-10',
  categoryId: CATEGORY_ID,
};

describe('POST /transactions', () => {
  it('cria transação e serializa valor e data', async () => {
    prismaMock.category.findFirst.mockResolvedValue(makeCategory());
    prismaMock.transaction.create.mockResolvedValue(makeTransaction() as never);

    const res = await api().post('/transactions').set(authHeader()).send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.amount).toBe(150.75);
    expect(res.body.date).toBe('2026-11-10');
    expect(res.body.category.name).toBe('Alimentação');

    const data = prismaMock.transaction.create.mock.calls[0][0].data as any;
    expect(data.userId).toBe(USER_ID);
    expect(data.date).toEqual(new Date('2026-11-10T00:00:00.000Z'));
  });

  it('permite transação sem categoria', async () => {
    prismaMock.transaction.create.mockResolvedValue(makeTransaction({ categoryId: null, category: null }) as never);

    const { categoryId, ...body } = validBody;
    const res = await api().post('/transactions').set(authHeader()).send(body);

    expect(res.status).toBe(201);
    expect(prismaMock.category.findFirst).not.toHaveBeenCalled();
  });

  it('rejeita categoria de tipo diferente da transação', async () => {
    prismaMock.category.findFirst.mockResolvedValue(makeCategory({ type: 'INCOME', name: 'Salário' }));

    const res = await api().post('/transactions').set(authHeader()).send(validBody);

    expect(res.status).toBe(422);
    expect(prismaMock.transaction.create).not.toHaveBeenCalled();
  });

  it('retorna 404 para categoria de outro usuário', async () => {
    prismaMock.category.findFirst.mockResolvedValue(null);

    const res = await api().post('/transactions').set(authHeader()).send(validBody);

    expect(res.status).toBe(404);
  });

  it.each([
    [{ amount: -10 }, 'amount'],
    [{ amount: 0 }, 'amount'],
    [{ amount: 10.123 }, 'amount'],
    [{ amount: '10' }, 'amount'],
    [{ date: '10/11/2026' }, 'date'],
    [{ type: 'OUTRO' }, 'type'],
    [{ description: '' }, 'description'],
  ])('valida payload %o', async (override, field) => {
    const res = await api()
      .post('/transactions')
      .set(authHeader())
      .send({ ...validBody, ...override });

    expect(res.status).toBe(422);
    expect(res.body.details).toHaveProperty(field);
  });
});

describe('GET /transactions', () => {
  it('lista com paginação e filtros', async () => {
    prismaMock.$transaction.mockResolvedValue([1, [makeTransaction()]] as never);

    const res = await api()
      .get('/transactions?type=EXPENSE&from=2026-11-01&to=2026-11-30&page=1&limit=10&search=merc')
      .set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });

    const where = prismaMock.transaction.count.mock.calls[0][0]?.where;
    expect(where).toMatchObject({
      userId: USER_ID,
      type: 'EXPENSE',
      date: { gte: new Date('2026-11-01T00:00:00.000Z'), lte: new Date('2026-11-30T00:00:00.000Z') },
      description: { contains: 'merc', mode: 'insensitive' },
    });
  });

  it('rejeita intervalo de datas invertido', async () => {
    const res = await api().get('/transactions?from=2026-12-01&to=2026-11-01').set(authHeader());
    expect(res.status).toBe(422);
  });

  it('rejeita limit acima de 100', async () => {
    const res = await api().get('/transactions?limit=500').set(authHeader());
    expect(res.status).toBe(422);
  });
});

describe('GET/PATCH/DELETE /transactions/:id', () => {
  it('retorna 404 para transação de outro usuário', async () => {
    prismaMock.transaction.findFirst.mockResolvedValue(null);

    const res = await api().get(`/transactions/${TRANSACTION_ID}`).set(authHeader());

    expect(res.status).toBe(404);
    expect(prismaMock.transaction.findFirst.mock.calls[0][0]?.where).toEqual({ id: TRANSACTION_ID, userId: USER_ID });
  });

  it('atualiza apenas a descrição sem revalidar categoria', async () => {
    prismaMock.transaction.findFirst.mockResolvedValue(makeTransaction() as never);
    prismaMock.transaction.update.mockResolvedValue(makeTransaction({ description: 'Feira' }) as never);

    const res = await api().patch(`/transactions/${TRANSACTION_ID}`).set(authHeader()).send({ description: 'Feira' });

    expect(res.status).toBe(200);
    expect(res.body.description).toBe('Feira');
    expect(prismaMock.category.findFirst).not.toHaveBeenCalled();
  });

  it('revalida a categoria ao mudar o tipo', async () => {
    prismaMock.transaction.findFirst.mockResolvedValue(makeTransaction() as never);
    prismaMock.category.findFirst.mockResolvedValue(makeCategory({ type: 'EXPENSE' }));

    const res = await api().patch(`/transactions/${TRANSACTION_ID}`).set(authHeader()).send({ type: 'INCOME' });

    expect(res.status).toBe(422);
    expect(prismaMock.transaction.update).not.toHaveBeenCalled();
  });

  it('permite remover a categoria com null', async () => {
    prismaMock.transaction.findFirst.mockResolvedValue(makeTransaction() as never);
    prismaMock.transaction.update.mockResolvedValue(makeTransaction({ categoryId: null, category: null }) as never);

    const res = await api().patch(`/transactions/${TRANSACTION_ID}`).set(authHeader()).send({ categoryId: null });

    expect(res.status).toBe(200);
    expect(res.body.category).toBeNull();
  });

  it('remove transação', async () => {
    prismaMock.transaction.findFirst.mockResolvedValue(makeTransaction() as never);
    prismaMock.transaction.delete.mockResolvedValue(makeTransaction() as never);

    const res = await api().delete(`/transactions/${TRANSACTION_ID}`).set(authHeader());

    expect(res.status).toBe(204);
  });
});
