import { User, IUser } from '../models/User.model';
import { hashPassword, comparePassword } from '../utils/password.util';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.util';
import { AppError } from '../utils/error.util';
import { StatusCodes } from 'http-status-codes';

export interface RegisterDTO {
  username: string;
  email: string;
  password: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: Partial<IUser>;
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  /**
   * Register a new user
   * @param data - User registration data
   * @returns User data with tokens
   * @throws AppError if user already exists
   */
  async register(data: RegisterDTO): Promise<AuthResponse> {
    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email: data.email }, { username: data.username }]
    });

    if (existingUser) {
      throw new AppError(
        'User with this email or username already exists',
        StatusCodes.CONFLICT
      );
    }

    // Hash password
    const hashedPassword = await hashPassword(data.password);

    // Create user
    const user = await User.create({
      username: data.username,
      email: data.email,
      password: hashedPassword
    });

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      email: user.email
    });

    const refreshToken = generateRefreshToken({
      userId: user._id.toString(),
      email: user.email
    });

    // Save refresh token to user
    user.refreshTokens.push(refreshToken);
    await user.save();

    return {
      user: user.toJSON(),
      accessToken,
      refreshToken
    };
  }

  /**
   * Login an existing user
   * @param data - User login credentials
   * @returns User data with tokens
   * @throws AppError if credentials are invalid
   */
  async login(data: LoginDTO): Promise<AuthResponse> {
    // Find user with password field
    const user = await User.findOne({ email: data.email }).select('+password +refreshTokens');

    if (!user) {
      throw new AppError('Invalid credentials', StatusCodes.UNAUTHORIZED);
    }

    // Verify password
    const isPasswordValid = await comparePassword(data.password, user.password);

    if (!isPasswordValid) {
      throw new AppError('Invalid credentials', StatusCodes.UNAUTHORIZED);
    }

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      email: user.email
    });

    const refreshToken = generateRefreshToken({
      userId: user._id.toString(),
      email: user.email
    });

    // Save refresh token
    user.refreshTokens.push(refreshToken);
    await user.save();

    // Remove password from response
    const userResponse = user.toJSON();

    return {
      user: userResponse,
      accessToken,
      refreshToken
    };
  }

  /**
   * Refresh access token using refresh token
   * @param refreshToken - Valid refresh token
   * @returns New access token
   * @throws AppError if refresh token is invalid
   */
  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const decoded = verifyRefreshToken(refreshToken);

      // Find user and verify token exists in database
      const user = await User.findById(decoded.userId).select('+refreshTokens');

      if (!user || !user.refreshTokens.includes(refreshToken)) {
        throw new AppError('Invalid refresh token', StatusCodes.UNAUTHORIZED);
      }

      // Generate new access token
      const accessToken = generateAccessToken({
        userId: user._id.toString(),
        email: user.email
      });

      return { accessToken };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Invalid refresh token', StatusCodes.UNAUTHORIZED);
    }
  }

  /**
   * Logout user by removing refresh token
   * @param userId - User ID
   * @param refreshToken - Refresh token to invalidate
   */
  async logout(userId: string, refreshToken: string): Promise<void> {
    const user = await User.findById(userId).select('+refreshTokens');

    if (user) {
      user.refreshTokens = user.refreshTokens.filter(token => token !== refreshToken);
      await user.save();
    }
  }
}
