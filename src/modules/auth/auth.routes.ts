import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { authenticate } from '../../middlewares/authenticate';
import { userId } from '../../utils/request';
import { loginSchema, registerSchema } from './auth.schemas';
import * as authService from './auth.service';

export const authRoutes = Router();

authRoutes.post('/register', validate({ body: registerSchema }), async (_req, res) => {
  res.status(201).json(await authService.register(res.locals.body));
});

authRoutes.post('/login', validate({ body: loginSchema }), async (_req, res) => {
  res.json(await authService.login(res.locals.body));
});

authRoutes.get('/me', authenticate, async (req, res) => {
  res.json(await authService.me(userId(req)));
});
