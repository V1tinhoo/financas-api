import { Prisma, TransactionType } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { MonthlySummaryQuery, YearlySummaryQuery } from './summary.schemas';

/** Arredonda para 2 casas decimais evitando erros de ponto flutuante. */
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Intervalo [início, fim) de um mês em UTC. */
export function monthRange(year: number, month: number) {
  return {
    start: new Date(Date.UTC(year, month - 1, 1)),
    end: new Date(Date.UTC(year, month, 1)),
  };
}

export async function monthly(userId: string, { year, month }: MonthlySummaryQuery) {
  const { start, end } = monthRange(year, month);
  const where: Prisma.TransactionWhereInput = { userId, date: { gte: start, lt: end } };

  const [totalsByType, totalsByCategory] = await Promise.all([
    prisma.transaction.groupBy({
      by: ['type'],
      where,
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ['categoryId', 'type'],
      where,
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  const totalOf = (type: TransactionType) =>
    Number(totalsByType.find((t) => t.type === type)?._sum.amount ?? 0);

  const income = totalOf('INCOME');
  const expense = totalOf('EXPENSE');
  const transactionCount = totalsByType.reduce((acc, t) => acc + t._count._all, 0);

  const categoryIds = totalsByCategory
    .map((c) => c.categoryId)
    .filter((id): id is string => id !== null);

  const categories = categoryIds.length
    ? await prisma.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, name: true },
      })
    : [];
  const nameById = new Map(categories.map((c) => [c.id, c.name]));

  const byCategory = totalsByCategory
    .map((c) => {
      const total = Number(c._sum.amount ?? 0);
      const base = c.type === 'INCOME' ? income : expense;
      return {
        categoryId: c.categoryId,
        name: c.categoryId ? (nameById.get(c.categoryId) ?? 'Desconhecida') : 'Sem categoria',
        type: c.type,
        total: round2(total),
        count: c._count._all,
        percentage: base > 0 ? round2((total / base) * 100) : 0,
      };
    })
    .sort((a, b) => (a.type === b.type ? b.total - a.total : a.type === 'INCOME' ? -1 : 1));

  return {
    period: { year, month, start: start.toISOString().slice(0, 10), end: new Date(end.getTime() - 1).toISOString().slice(0, 10) },
    income: round2(income),
    expense: round2(expense),
    balance: round2(income - expense),
    transactionCount,
    byCategory,
  };
}

type MonthRow = { month: number; type: TransactionType; total: Prisma.Decimal | number | string };

export async function yearly(userId: string, { year }: YearlySummaryQuery) {
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1));

  const rows = await prisma.$queryRaw<MonthRow[]>(Prisma.sql`
    SELECT EXTRACT(MONTH FROM "date")::int AS month, "type", SUM("amount") AS total
    FROM "transactions"
    WHERE "user_id" = ${userId} AND "date" >= ${start} AND "date" < ${end}
    GROUP BY 1, 2
    ORDER BY 1
  `);

  const months = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const sum = (type: TransactionType) =>
      Number(rows.find((r) => r.month === month && r.type === type)?.total ?? 0);
    const income = sum('INCOME');
    const expense = sum('EXPENSE');
    return { month, income: round2(income), expense: round2(expense), balance: round2(income - expense) };
  });

  const income = months.reduce((a, m) => a + m.income, 0);
  const expense = months.reduce((a, m) => a + m.expense, 0);

  return {
    year,
    income: round2(income),
    expense: round2(expense),
    balance: round2(income - expense),
    months,
  };
}
