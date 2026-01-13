import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.util';
import { User } from '../models/User.model';
import { AppError } from '../utils/error.util';
import { StatusCodes } from 'http-status-codes';

/**
 * Middleware to authenticate requests using JWT
 * Verifies the access token and attaches user info to request
 */
export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No token provided', StatusCodes.UNAUTHORIZED);
    }

    // Extract token from "Bearer <token>"
    const token = authHeader.substring(7);

    // Verify token
    const decoded = verifyAccessToken(token);

    // Verify user still exists
    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new AppError('User not found', StatusCodes.UNAUTHORIZED);
    }

    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      email: decoded.email
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
    } else {
      next(new AppError('Invalid or expired token', StatusCodes.UNAUTHORIZED));
    }
  }
};
