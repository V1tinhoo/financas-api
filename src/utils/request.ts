import { Request } from 'express';
import { AppError } from '../errors/app-error';

/** Retorna o ID do usuário autenticado (definido pelo middleware `authenticate`). */
export function userId(req: Request): string {
  if (!req.userId) throw new AppError('Não autenticado', 401);
  return req.userId;
}
