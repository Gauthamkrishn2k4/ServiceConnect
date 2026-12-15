import { ServiceCategory } from '../models';
import { ApiError } from '../utils/ApiError';
import type { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validators';

const COLLATION = { locale: 'en', strength: 2 } as const;

export function listActiveCategories() {
  return ServiceCategory.find({ isActive: true }).collation(COLLATION).sort({ name: 1 });
}

export function listAllCategories() {
  return ServiceCategory.find().collation(COLLATION).sort({ name: 1 });
}

export async function createCategory(input: CreateCategoryInput) {
  return ServiceCategory.create(input);
}

async function findOrFail(id: string) {
  const category = await ServiceCategory.findById(id);
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const category = await findOrFail(id);
  category.name = input.name;
  category.description = input.description;
  await category.save();
  return category;
}

export async function setCategoryStatus(id: string, isActive: boolean) {
  const category = await findOrFail(id);
  category.isActive = isActive;
  await category.save();
  return category;
}
