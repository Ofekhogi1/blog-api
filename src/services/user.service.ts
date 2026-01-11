import { User, IUser } from '../models/User.model';
import { AppError } from '../utils/error.util';
import { StatusCodes } from 'http-status-codes';
import { hashPassword } from '../utils/password.util';

export interface UpdateUserDTO {
  username?: string;
  email?: string;
  password?: string;
  profileInfo?: {
    firstName?: string;
    lastName?: string;
    bio?: string;
    avatar?: string;
  };
}

export class UserService {
  /**
   * Get all users with pagination
   * @param page - Page number
   * @param limit - Items per page
   * @returns Paginated users
   */
  async getAllUsers(page: number = 1, limit: number = 10): Promise<{
    users: IUser[];
    total: number;
    page: number;
    pages: number;
  }> {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments()
    ]);

    return {
      users,
      total,
      page,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Get a user by ID
   * @param userId - User ID
   * @returns User data
   * @throws AppError if user not found
   */
  async getUserById(userId: string): Promise<IUser> {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError('User not found', StatusCodes.NOT_FOUND);
    }

    return user;
  }

  /**
   * Update user profile
   * @param userId - User ID
   * @param data - Update data
   * @returns Updated user
   * @throws AppError if user not found or validation fails
   */
  async updateUser(userId: string, data: UpdateUserDTO): Promise<IUser> {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError('User not found', StatusCodes.NOT_FOUND);
    }

    // Check username uniqueness if being changed
    if (data.username && data.username !== user.username) {
      const existingUser = await User.findOne({ username: data.username });
      if (existingUser) {
        throw new AppError('Username already taken', StatusCodes.CONFLICT);
      }
    }

    // Check email uniqueness if being changed
    if (data.email && data.email !== user.email) {
      const existingUser = await User.findOne({ email: data.email });
      if (existingUser) {
        throw new AppError('Email already in use', StatusCodes.CONFLICT);
      }
    }

    // Hash password if being changed
    if (data.password) {
      data.password = await hashPassword(data.password);
    }

    Object.assign(user, data);
    await user.save();

    return user;
  }

  /**
   * Delete a user
   * @param userId - User ID
   * @throws AppError if user not found
   */
  async deleteUser(userId: string): Promise<void> {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError('User not found', StatusCodes.NOT_FOUND);
    }

    // In a real app, you might also want to delete user's posts and comments
    await user.deleteOne();
  }
}
