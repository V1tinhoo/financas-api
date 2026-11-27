import { z } from 'zod';
import { transactionTypeSchema } from '../categories/categories.schemas';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD')
  .transform((v) => new Date(`${v}T00:00:00.000Z`))
  .refine((d) => !Number.isNaN(d.getTime()), 'Data inválida');

const amount = z
  .number({ invalid_type_error: 'Valor deve ser numérico' })
  .positive('Valor deve ser maior que zero')
  .max(9_999_999_999.99)
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, {
    message: 'Valor deve ter no máximo 2 casas decimais',
  });

export const createTransactionSchema = z.object({
  description: z.string().trim().min(1, 'Descrição obrigatória').max(255),
  amount,
  type: transactionTypeSchema,
  date: isoDate,
  categoryId: z.string().uuid('categoryId inválido').nullish(),
});

export const updateTransactionSchema = createTransactionSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Informe ao menos um campo');

export const listTransactionsQuerySchema = z
  .object({
    type: transactionTypeSchema.optional(),
    categoryId: z.string().uuid('categoryId inválido').optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    search: z.string().trim().min(1).max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: '`from` deve ser anterior ou igual a `to`',
    path: ['from'],
  });

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;
