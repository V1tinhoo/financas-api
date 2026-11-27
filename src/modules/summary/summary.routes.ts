import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { userId } from '../../utils/request';
import { monthlySummaryQuerySchema, yearlySummaryQuerySchema } from './summary.schemas';
import * as service from './summary.service';

export const summaryRoutes = Router();

summaryRoutes.get('/monthly', validate({ query: monthlySummaryQuerySchema }), async (req, res) => {
  res.json(await service.monthly(userId(req), res.locals.query));
});

summaryRoutes.get('/yearly', validate({ query: yearlySummaryQuerySchema }), async (req, res) => {
  res.json(await service.yearly(userId(req), res.locals.query));
});
