import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export type TokenPayload = { sub: string };

export function signToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === 'string' || !decoded.sub) {
    throw new Error('Payload inválido');
  }
  return { sub: decoded.sub };
}
