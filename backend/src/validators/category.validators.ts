import { z } from 'zod';

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    description: z.string().trim().max(300).default(''),
    isActive: z.boolean().default(true),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(300).default(''),
  })
  .strict();

export const categoryStatusSchema = z.object({ isActive: z.boolean() }).strict();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
