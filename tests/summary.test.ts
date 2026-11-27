import { describe, expect, it, Mock } from 'vitest';
import { Prisma } from '@prisma/client';
import { api, authHeader, prismaMock, USER_ID } from './helpers';
import { monthRange } from '../src/modules/summary/summary.service';

// groupBy tem tipos genéricos complexos demais para o mock tipado
const groupBy = () => prismaMock.transaction.groupBy as unknown as Mock;
const D = (v: string) => new Prisma.Decimal(v);
const FOOD = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const RENT = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SALARY = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

describe('monthRange', () => {
  it('calcula intervalo do mês, inclusive dezembro', () => {
    expect(monthRange(2026, 2)).toEqual({
      start: new Date('2026-02-01T00:00:00.000Z'),
      end: new Date('2026-03-01T00:00:00.000Z'),
    });
    expect(monthRange(2026, 12).end).toEqual(new Date('2027-01-01T00:00:00.000Z'));
  });
});

describe('GET /summary/monthly', () => {
  it('calcula receitas, despesas, saldo e percentuais por categoria', async () => {
    groupBy()
      .mockResolvedValueOnce([
        { type: 'INCOME', _sum: { amount: D('5000.00') }, _count: { _all: 1 } },
        { type: 'EXPENSE', _sum: { amount: D('2000.10') }, _count: { _all: 4 } },
      ] as never)
      .mockResolvedValueOnce([
        { categoryId: SALARY, type: 'INCOME', _sum: { amount: D('5000.00') }, _count: { _all: 1 } },
        { categoryId: FOOD, type: 'EXPENSE', _sum: { amount: D('500.10') }, _count: { _all: 2 } },
        { categoryId: RENT, type: 'EXPENSE', _sum: { amount: D('1500.00') }, _count: { _all: 1 } },
        { categoryId: null, type: 'EXPENSE', _sum: { amount: D('0.00') }, _count: { _all: 1 } },
      ] as never);
    prismaMock.category.findMany.mockResolvedValue([
      { id: SALARY, name: 'Salário' },
      { id: FOOD, name: 'Alimentação' },
      { id: RENT, name: 'Moradia' },
    ] as never);

    const res = await api().get('/summary/monthly?year=2026&month=11').set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      period: { year: 2026, month: 11, start: '2026-11-01', end: '2026-11-30' },
      income: 5000,
      expense: 2000.1,
      balance: 2999.9,
      transactionCount: 5,
    });

    expect(res.body.byCategory.map((c: any) => c.name)).toEqual([
      'Salário',
      'Moradia',
      'Alimentação',
      'Sem categoria',
    ]);
    const rent = res.body.byCategory.find((c: any) => c.name === 'Moradia');
    expect(rent.percentage).toBe(75);

    const where = groupBy().mock.calls[0][0].where;
    expect(where).toEqual({
      userId: USER_ID,
      date: { gte: new Date('2026-11-01T00:00:00.000Z'), lt: new Date('2026-12-01T00:00:00.000Z') },
    });
  });

  it('retorna zeros para mês sem transações', async () => {
    groupBy().mockResolvedValue([] as never);

    const res = await api().get('/summary/monthly?year=2026&month=1').set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ income: 0, expense: 0, balance: 0, transactionCount: 0, byCategory: [] });
    expect(prismaMock.category.findMany).not.toHaveBeenCalled();
  });

  it('valida mês', async () => {
    const res = await api().get('/summary/monthly?year=2026&month=13').set(authHeader());
    expect(res.status).toBe(422);
  });
});

describe('GET /summary/yearly', () => {
  it('agrega por mês e preenche meses vazios', async () => {
    prismaMock.$queryRaw.mockResolvedValue([
      { month: 1, type: 'INCOME', total: D('3000.00') },
      { month: 1, type: 'EXPENSE', total: D('1200.50') },
      { month: 3, type: 'EXPENSE', total: D('800.00') },
    ] as never);

    const res = await api().get('/summary/yearly?year=2026').set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body.months).toHaveLength(12);
    expect(res.body.months[0]).toEqual({ month: 1, income: 3000, expense: 1200.5, balance: 1799.5 });
    expect(res.body.months[1]).toEqual({ month: 2, income: 0, expense: 0, balance: 0 });
    expect(res.body).toMatchObject({ year: 2026, income: 3000, expense: 2000.5, balance: 999.5 });
  });
});
