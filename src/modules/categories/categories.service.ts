import { prisma } from '../../lib/prisma';
import { notFound } from '../../errors/app-error';
import {
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateCategoryInput,
} from './categories.schemas';

export async function list(userId: string, query: ListCategoriesQuery) {
  return prisma.category.findMany({
    where: { userId, type: query.type },
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
  });
}

export async function findOwned(userId: string, id: string) {
  const category = await prisma.category.findFirst({ where: { id, userId } });
  if (!category) throw notFound('Categoria');
  return category;
}

export async function create(userId: string, input: CreateCategoryInput) {
  return prisma.category.create({ data: { ...input, userId } });
}

export async function update(userId: string, id: string, input: UpdateCategoryInput) {
  await findOwned(userId, id);
  return prisma.category.update({ where: { id }, data: input });
}

export async function remove(userId: string, id: string) {
  await findOwned(userId, id);
  // Transações vinculadas ficam sem categoria (onDelete: SetNull)
  await prisma.category.delete({ where: { id } });
}
