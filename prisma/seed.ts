import { PrismaClient, TransactionType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DEFAULT_CATEGORIES } from '../src/modules/auth/auth.service';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@financas.dev';

async function main() {
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } });

  const user = await prisma.user.create({
    data: {
      name: 'Usuário Demo',
      email: DEMO_EMAIL,
      passwordHash: await bcrypt.hash('demo12345', 10),
      categories: { create: DEFAULT_CATEGORIES.map((c) => ({ ...c })) },
    },
    include: { categories: true },
  });

  const cat = (name: string) => user.categories.find((c) => c.name === name)!.id;

  const today = new Date();
  const day = (monthsAgo: number, d: number) =>
    new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - monthsAgo, d));

  const rows: { description: string; amount: number; type: TransactionType; category: string; d: number }[] = [
    { description: 'Salário', amount: 5200, type: 'INCOME', category: 'Salário', d: 5 },
    { description: 'Aluguel', amount: 1600, type: 'EXPENSE', category: 'Moradia', d: 8 },
    { description: 'Mercado', amount: 642.37, type: 'EXPENSE', category: 'Alimentação', d: 12 },
    { description: 'Uber', amount: 89.9, type: 'EXPENSE', category: 'Transporte', d: 14 },
    { description: 'Cinema', amount: 64, type: 'EXPENSE', category: 'Lazer', d: 20 },
    { description: 'Projeto freelance', amount: 1200, type: 'INCOME', category: 'Freelance', d: 22 },
  ];

  await prisma.transaction.createMany({
    data: [0, 1, 2].flatMap((monthsAgo) =>
      rows.map((r) => ({
        description: r.description,
        amount: r.amount,
        type: r.type,
        date: day(monthsAgo, r.d),
        categoryId: cat(r.category),
        userId: user.id,
      })),
    ),
  });

  console.log(`✅ Seed concluído — login: ${DEMO_EMAIL} / demo12345`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
