import { RequestHandler } from 'express';
import { AppError } from '../errors/app-error';
import { verifyToken } from '../lib/jwt';

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('Token não informado', 401));
  }

  try {
    const payload = verifyToken(header.slice(7));
    req.userId = payload.sub;
    next();
  } catch {
    next(new AppError('Token inválido ou expirado', 401));
  }
};
