import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { AuthService, TokenPayload } from '../services/AuthService';

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
        username: string;
      };
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Missing authorization token' });
    }

    const payload = jwt.verify(token, config.jwtSecret) as TokenPayload;
    req.user = {
      userId: payload.userId,
      email: payload.email,
      username: payload.username,
    };

    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (token) {
      const payload = jwt.verify(token, config.jwtSecret) as TokenPayload;
      req.user = {
        userId: payload.userId,
        email: payload.email,
        username: payload.username,
      };
    }
  } catch (error) {
    // Ignore errors for optional auth
  }
  next();
}

function extractToken(req: Request): string | null {
  // Check Bearer token in Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }

  // Check httpOnly cookie
  const token = req.cookies?.accessToken;
  if (token) {
    return token;
  }

  return null;
}
