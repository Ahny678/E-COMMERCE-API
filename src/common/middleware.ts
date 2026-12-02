import { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Schema } from 'joi';
import { config } from '../config/env';
import { badRequest, forbidden, HttpError, unauthorized } from './errors';

export type Role = 'customer' | 'admin';
export interface AuthUser {
  id: number;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// Chain of Responsibility: each link either passes the request on or stops it with an error.
// Routes compose them in order: validate -> authenticate -> authorize.

export const validate =
  (schema: Schema): RequestHandler =>
  (req, _res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) return next(badRequest(error.message));
    req.body = value;
    next();
  };

export const authenticate: RequestHandler = (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return next(unauthorized());
  try {
    const payload = jwt.verify(token, config.jwtSecret) as unknown as { sub: number; role: Role };
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(unauthorized('Invalid token'));
  }
};

export const authorize =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(forbidden());
    next();
  };

export const adminOnly: RequestHandler[] = [authenticate, authorize('admin')];

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}
