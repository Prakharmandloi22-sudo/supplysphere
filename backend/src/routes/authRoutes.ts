import { Router } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/authService';
import { authenticate } from '../middleware/auth';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

router.post('/login', (req, res, next) => {
  try {
    const validated = loginSchema.parse(req.body);
    const result = AuthService.login(validated.email, validated.password);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req, res, next) => {
  try {
    const profile = AuthService.getProfile(req.user!.id);
    res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
});

export default router;
