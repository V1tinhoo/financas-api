import { beforeEach, vi } from 'vitest';
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended';
import type { PrismaClient } from '@prisma/client';

vi.mock('../src/lib/prisma', () => ({
  prisma: mockDeep<PrismaClient>(),
}));

beforeEach(async () => {
  const { prisma } = await import('../src/lib/prisma');
  mockReset(prisma as unknown as DeepMockProxy<PrismaClient>);
});
