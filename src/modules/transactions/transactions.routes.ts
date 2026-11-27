import { Router } from 'express';
import { idParamSchema, validate } from '../../middlewares/validate';
import { userId } from '../../utils/request';
import {
  createTransactionSchema,
  listTransactionsQuerySchema,
  updateTransactionSchema,
} from './transactions.schemas';
import * as service from './transactions.service';

export const transactionsRoutes = Router();

transactionsRoutes.get('/', validate({ query: listTransactionsQuerySchema }), async (req, res) => {
  res.json(await service.list(userId(req), res.locals.query));
});

transactionsRoutes.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
  res.json(await service.findOwned(userId(req), res.locals.params.id));
});

transactionsRoutes.post('/', validate({ body: createTransactionSchema }), async (req, res) => {
  res.status(201).json(await service.create(userId(req), res.locals.body));
});

transactionsRoutes.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateTransactionSchema }),
  async (req, res) => {
    res.json(await service.update(userId(req), res.locals.params.id, res.locals.body));
  },
);

transactionsRoutes.delete('/:id', validate({ params: idParamSchema }), async (req, res) => {
  await service.remove(userId(req), res.locals.params.id);
  res.status(204).send();
});
