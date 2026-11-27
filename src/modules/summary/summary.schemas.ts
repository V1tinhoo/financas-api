import { z } from 'zod';

const now = () => new Date();

export const monthlySummaryQuerySchema = z.object({
  year: z.coerce.number().int().min(1900).max(2100).default(() => now().getUTCFullYear()),
  month: z.coerce.number().int().min(1).max(12).default(() => now().getUTCMonth() + 1),
});

export const yearlySummaryQuerySchema = z.object({
  year: z.coerce.number().int().min(1900).max(2100).default(() => now().getUTCFullYear()),
});

export type MonthlySummaryQuery = z.infer<typeof monthlySummaryQuerySchema>;
export type YearlySummaryQuery = z.infer<typeof yearlySummaryQuerySchema>;
