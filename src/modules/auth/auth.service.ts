import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma';
import { signToken } from '../../lib/jwt';
import { AppError, notFound } from '../../errors/app-error';
import { LoginInput, RegisterInput } from './auth.schemas';

const publicUser = { id: true, name: true, email: true, createdAt: true } as const;

/** Categorias criadas automaticamente para todo novo usuário. */
export const DEFAULT_CATEGORIES = [
  { name: 'Salário', type: 'INCOME' },
  { name: 'Freelance', type: 'INCOME' },
  { name: 'Investimentos', type: 'INCOME' },
  { name: 'Alimentação', type: 'EXPENSE' },
  { name: 'Moradia', type: 'EXPENSE' },
  { name: 'Transporte', type: 'EXPENSE' },
  { name: 'Saúde', type: 'EXPENSE' },
  { name: 'Lazer', type: 'EXPENSE' },
  { name: 'Educação', type: 'EXPENSE' },
] as const;

export async function register(input: RegisterInput) {
  const exists = await prisma.user.findUnique({ where: { email: input.email } });
  if (exists) throw new AppError('E-mail já cadastrado', 409);

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      categories: { create: DEFAULT_CATEGORIES.map((c) => ({ ...c })) },
    },
    select: publicUser,
  });

  return { user, token: signToken(user.id) };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  const valid = user && (await bcrypt.compare(input.password, user.passwordHash));
  if (!user || !valid) throw new AppError('E-mail ou senha incorretos', 401);

  return {
    user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
    token: signToken(user.id),
  };
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUser });
  if (!user) throw notFound('Usuário');
  return user;
}
