import { Prisma, Transaction, TransactionType } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError, notFound } from '../../errors/app-error';
import {
  CreateTransactionInput,
  ListTransactionsQuery,
  UpdateTransactionInput,
} from './transactions.schemas';

const include = { category: { select: { id: true, name: true, type: true } } } as const;

type TransactionWithCategory = Transaction & {
  category: { id: string; name: string; type: TransactionType } | null;
};

/** Converte Decimal -> number e Date -> YYYY-MM-DD para a resposta da API. */
export function serialize(t: TransactionWithCategory) {
  return {
    id: t.id,
    description: t.description,
    amount: Number(t.amount),
    type: t.type,
    date: t.date.toISOString().slice(0, 10),
    category: t.category,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

async function assertCategory(userId: string, categoryId: string, type: TransactionType) {
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
  if (!category) throw notFound('Categoria');
  if (category.type !== type) {
    throw new AppError(`Categoria "${category.name}" é do tipo ${category.type}, mas a transação é ${type}`, 422);
  }
}

async function findOwnedRaw(userId: string, id: string) {
  const transaction = await prisma.transaction.findFirst({ where: { id, userId }, include });
  if (!transaction) throw notFound('Transação');
  return transaction;
}

export async function list(userId: string, q: ListTransactionsQuery) {
  const where: Prisma.TransactionWhereInput = {
    userId,
    type: q.type,
    categoryId: q.categoryId,
    date: q.from || q.to ? { gte: q.from, lte: q.to } : undefined,
    description: q.search ? { contains: q.search, mode: 'insensitive' } : undefined,
  };

  const [total, items] = await prisma.$transaction([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
  ]);

  return {
    data: items.map(serialize),
    meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
  };
}

export async function findOwned(userId: string, id: string) {
  return serialize(await findOwnedRaw(userId, id));
}

export async function create(userId: string, input: CreateTransactionInput) {
  if (input.categoryId) await assertCategory(userId, input.categoryId, input.type);

  const created = await prisma.transaction.create({
    data: { ...input, categoryId: input.categoryId ?? null, userId },
    include,
  });
  return serialize(created);
}

export async function update(userId: string, id: string, input: UpdateTransactionInput) {
  const current = await findOwnedRaw(userId, id);

  const type = input.type ?? current.type;
  const categoryId = input.categoryId === undefined ? current.categoryId : input.categoryId;

  if (categoryId && (input.categoryId !== undefined || input.type !== undefined)) {
    await assertCategory(userId, categoryId, type);
  }

  const updated = await prisma.transaction.update({
    where: { id },
    data: { ...input, categoryId },
    include,
  });
  return serialize(updated);
}

export async function remove(userId: string, id: string) {
  await findOwnedRaw(userId, id);
  await prisma.transaction.delete({ where: { id } });
}
