import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';
import * as categoryService from '../services/category.service';
import type { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validators';

export const listPublic = asyncHandler(async (_req, res) => {
  sendSuccess(res, await categoryService.listActiveCategories());
});

export const listAdmin = asyncHandler(async (_req, res) => {
  sendSuccess(res, await categoryService.listAllCategories());
});

export const create = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body as CreateCategoryInput);
  sendSuccess(res, category, { status: 201, message: 'Category created' });
});

export const update = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id as string, req.body as UpdateCategoryInput);
  sendSuccess(res, category, { message: 'Category updated' });
});

export const setStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body as { isActive: boolean };
  const category = await categoryService.setCategoryStatus(req.params.id as string, isActive);
  sendSuccess(res, category, { message: isActive ? 'Category activated' : 'Category deactivated' });
});
