import { z } from 'zod';

export const transactionTypeSchema = z.enum(['INCOME', 'EXPENSE'], {
  errorMap: () => ({ message: 'Tipo deve ser INCOME ou EXPENSE' }),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Nome obrigatório').max(50),
  type: transactionTypeSchema,
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Informe ao menos um campo');

export const listCategoriesQuerySchema = z.object({
  type: transactionTypeSchema.optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;
