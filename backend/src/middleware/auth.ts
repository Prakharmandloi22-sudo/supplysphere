import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { AppError } from './errorHandler';
import { UserRole, User } from '../types';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Missing Bearer token.', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as User;
    req.user = decoded;
    next();
  } catch (err: any) {
    return next(new AppError('Invalid or expired authentication token.', 401, 'INVALID_TOKEN'));
  }
};

export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Unauthenticated user.', 401, 'UNAUTHORIZED'));
    }

    if (req.user.role === 'ADMIN') {
      return next(); // Admins bypass role checks
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Forbidden: Role '${req.user.role}' is not authorized for this resource. Required: [${allowedRoles.join(', ')}]`,
          403,
          'FORBIDDEN'
        )
      );
    }

    next();
  };
};

/**
 * Scopes warehouse operations: if the user is pinned to a warehouse,
 * they can only perform actions within their assigned warehouse.
 */
export const scopeWarehouse = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role === 'ADMIN') {
    return next();
  }

  const requestedWarehouseId = req.body.warehouseId || req.query.warehouseId || req.params.warehouseId;
  if (req.user.warehouseId && requestedWarehouseId && req.user.warehouseId !== requestedWarehouseId) {
    return next(
      new AppError(
        `Cross-facility access denied. Your account is scoped to warehouse ${req.user.warehouseId}.`,
        403,
        'WAREHOUSE_ACCESS_DENIED'
      )
    );
  }

  next();
};
