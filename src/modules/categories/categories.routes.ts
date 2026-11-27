import { Router } from 'express';
import { idParamSchema, validate } from '../../middlewares/validate';
import { userId } from '../../utils/request';
import {
  createCategorySchema,
  listCategoriesQuerySchema,
  updateCategorySchema,
} from './categories.schemas';
import * as service from './categories.service';

export const categoriesRoutes = Router();

categoriesRoutes.get('/', validate({ query: listCategoriesQuerySchema }), async (req, res) => {
  res.json(await service.list(userId(req), res.locals.query));
});

categoriesRoutes.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
  res.json(await service.findOwned(userId(req), res.locals.params.id));
});

categoriesRoutes.post('/', validate({ body: createCategorySchema }), async (req, res) => {
  res.status(201).json(await service.create(userId(req), res.locals.body));
});

categoriesRoutes.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateCategorySchema }),
  async (req, res) => {
    res.json(await service.update(userId(req), res.locals.params.id, res.locals.body));
  },
);

categoriesRoutes.delete('/:id', validate({ params: idParamSchema }), async (req, res) => {
  await service.remove(userId(req), res.locals.params.id);
  res.status(204).send();
});
