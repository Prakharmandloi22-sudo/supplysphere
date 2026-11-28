import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/store';
import { config } from '../config';
import { AppError } from '../middleware/errorHandler';
import { User, UserRole } from '../types';

export class AuthService {
  static login(email: string, passwordPlain: string) {
    const user = Array.from(db.users.values()).find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user || !user.isActive) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isValid = bcrypt.compareSync(passwordPlain, user.passwordHash);
    if (!isValid) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const payload = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      plantId: user.plantId,
      warehouseId: user.warehouseId,
      department: user.department,
      approvalLimit: user.approvalLimit,
      supplierId: user.supplierId
    };

    const token = jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn as any });
    return { token, user: payload };
  }

  static getProfile(userId: string) {
    const user = db.users.get(userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }
}
