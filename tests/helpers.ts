import { Category, Prisma, PrismaClient } from '@prisma/client';
import type { DeepMockProxy } from 'vitest-mock-extended';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { signToken } from '../src/lib/jwt';

export const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
export const app = createApp();
export const api = () => request(app);

export const USER_ID = '11111111-1111-4111-8111-111111111111';
export const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
export const CATEGORY_ID = '33333333-3333-4333-8333-333333333333';
export const TRANSACTION_ID = '44444444-4444-4444-8444-444444444444';

export const authHeader = (userId = USER_ID) => ({ Authorization: `Bearer ${signToken(userId)}` });

const now = new Date('2026-11-01T12:00:00.000Z');

export const makeCategory = (overrides: Partial<Category> = {}): Category => ({
  id: CATEGORY_ID,
  name: 'Alimentação',
  type: 'EXPENSE',
  userId: USER_ID,
  createdAt: now,
  updatedAt: now,
  ...overrides,
});

export const makeTransaction = (overrides: Record<string, unknown> = {}) => ({
  id: TRANSACTION_ID,
  description: 'Mercado',
  amount: new Prisma.Decimal('150.75'),
  type: 'EXPENSE' as const,
  date: new Date('2026-11-10T00:00:00.000Z'),
  userId: USER_ID,
  categoryId: CATEGORY_ID,
  category: { id: CATEGORY_ID, name: 'Alimentação', type: 'EXPENSE' as const },
  createdAt: now,
  updatedAt: now,
  ...overrides,
});
