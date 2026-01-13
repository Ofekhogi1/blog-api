import { AuthService } from '../../../services/auth.service';
import { User } from '../../../models/User.model';
import { hashPassword } from '../../../utils/password.util';
import { AppError } from '../../../utils/error.util';

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      const result = await authService.register(userData);

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe(userData.email);
      expect(result.user.username).toBe(userData.username);
      expect(result.user).not.toHaveProperty('password');
    });

    it('should throw error if user with email already exists', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      await authService.register(userData);

      await expect(authService.register({
        username: 'anotheruser',
        email: 'test@example.com',
        password: 'password456'
      })).rejects.toThrow(AppError);
    });

    it('should throw error if user with username already exists', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      await authService.register(userData);

      await expect(authService.register({
        username: 'testuser',
        email: 'another@example.com',
        password: 'password456'
      })).rejects.toThrow(AppError);
    });

    it('should hash password before saving', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      await authService.register(userData);

      const user = await User.findOne({ email: userData.email }).select('+password');
      expect(user?.password).not.toBe(userData.password);
      expect(user?.password).toMatch(/^\$2[aby]\$.{56}$/); // bcrypt hash pattern
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      // Create a test user before each login test
      const hashedPassword = await hashPassword('password123');
      await User.create({
        username: 'testuser',
        email: 'test@example.com',
        password: hashedPassword
      });
    });

    it('should login user with correct credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123'
      };

      const result = await authService.login(loginData);

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe(loginData.email);
    });

    it('should throw error with incorrect email', async () => {
      const loginData = {
        email: 'wrong@example.com',
        password: 'password123'
      };

      await expect(authService.login(loginData)).rejects.toThrow(AppError);
      await expect(authService.login(loginData)).rejects.toThrow('Invalid credentials');
    });

    it('should throw error with incorrect password', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'wrongpassword'
      };

      await expect(authService.login(loginData)).rejects.toThrow(AppError);
      await expect(authService.login(loginData)).rejects.toThrow('Invalid credentials');
    });

    it('should save refresh token to user', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123'
      };

      const result = await authService.login(loginData);

      const user = await User.findOne({ email: loginData.email }).select('+refreshTokens');
      expect(user?.refreshTokens).toContain(result.refreshToken);
    });
  });

  describe('refresh', () => {
    it('should generate new access token with valid refresh token', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      const registerResult = await authService.register(userData);
      const refreshToken = registerResult.refreshToken;

      // Wait 1 second to ensure different iat claim
      await new Promise(resolve => setTimeout(resolve, 1000));

      const result = await authService.refresh(refreshToken);

      expect(result.accessToken).toBeDefined();
      expect(result.accessToken).not.toBe(registerResult.accessToken);
    });

    it('should throw error with invalid refresh token', async () => {
      const invalidToken = 'invalid.token.here';

      await expect(authService.refresh(invalidToken)).rejects.toThrow(AppError);
    });

    it('should throw error if token not in database', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      const registerResult = await authService.register(userData);

      // Remove token from database
      const user = await User.findOne({ email: userData.email }).select('+refreshTokens');
      if (user) {
        user.refreshTokens = [];
        await user.save();
      }

      await expect(authService.refresh(registerResult.refreshToken)).rejects.toThrow(AppError);
    });
  });

  describe('logout', () => {
    it('should remove refresh token from user', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      const registerResult = await authService.register(userData);
      const userId = (registerResult.user as any)._id;
      const refreshToken = registerResult.refreshToken;

      await authService.logout(userId, refreshToken);

      const user = await User.findById(userId).select('+refreshTokens');
      expect(user?.refreshTokens).not.toContain(refreshToken);
    });

    it('should handle logout for non-existent user', async () => {
      const fakeUserId = '507f1f77bcf86cd799439011';
      const fakeToken = 'fake.refresh.token';

      await expect(authService.logout(fakeUserId, fakeToken)).resolves.not.toThrow();
    });
  });
});
