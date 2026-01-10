import { PostService } from '../../../services/post.service';
import { Post } from '../../../models/Post.model';
import { User } from '../../../models/User.model';
import { AppError } from '../../../utils/error.util';
import { hashPassword } from '../../../utils/password.util';

describe('PostService', () => {
  let postService: PostService;
  let testUserId: string;

  beforeEach(async () => {
    postService = new PostService();

    // Create a test user
    const hashedPassword = await hashPassword('password123');
    const user = await User.create({
      username: 'testuser',
      email: 'test@example.com',
      password: hashedPassword
    });
    testUserId = user._id.toString();
  });

  describe('createPost', () => {
    it('should create a new post successfully', async () => {
      const postData = {
        title: 'Test Post',
        content: 'This is test content for the post'
      };

      const result = await postService.createPost(testUserId, postData);

      expect(result).toBeDefined();
      expect(result.title).toBe(postData.title);
      expect(result.content).toBe(postData.content);
      expect(result.author).toBeDefined();
    });
  });

  describe('getAllPosts', () => {
    it('should return paginated posts', async () => {
      // Create test posts
      await Post.create({
        title: 'Post 1',
        content: 'Content 1 test content',
        author: testUserId
      });
      await Post.create({
        title: 'Post 2',
        content: 'Content 2 test content',
        author: testUserId
      });

      const result = await postService.getAllPosts(1, 10);

      expect(result.posts).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
    });

    it('should filter posts by author', async () => {
      const anotherUser = await User.create({
        username: 'another',
        email: 'another@example.com',
        password: await hashPassword('password')
      });

      await Post.create({
        title: 'Post 1',
        content: 'Content for post 1',
        author: testUserId
      });
      await Post.create({
        title: 'Post 2',
        content: 'Content for post 2',
        author: anotherUser._id
      });

      const result = await postService.getAllPosts(1, 10, testUserId);

      expect(result.posts).toHaveLength(1);
      expect(result.posts[0].author._id.toString()).toBe(testUserId);
    });
  });

  describe('getPostById', () => {
    it('should return post by ID', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content for the post',
        author: testUserId
      });

      const result = await postService.getPostById(post._id.toString());

      expect(result).toBeDefined();
      expect(result._id.toString()).toBe(post._id.toString());
      expect(result.title).toBe(post.title);
    });

    it('should throw error if post not found', async () => {
      const fakeId = '507f1f77bcf86cd799439011';

      await expect(postService.getPostById(fakeId)).rejects.toThrow(AppError);
    });
  });

  describe('updatePost', () => {
    it('should update post successfully', async () => {
      const post = await Post.create({
        title: 'Original Title',
        content: 'Original content for post',
        author: testUserId
      });

      const updateData = {
        title: 'Updated Title',
        content: 'Updated content'
      };

      const result = await postService.updatePost(post._id.toString(), testUserId, updateData);

      expect(result.title).toBe(updateData.title);
      expect(result.content).toBe(updateData.content);
    });

    it('should throw error if user not owner', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content for the post',
        author: testUserId
      });

      const anotherUserId = '507f1f77bcf86cd799439011';

      await expect(
        postService.updatePost(post._id.toString(), anotherUserId, { title: 'New Title' })
      ).rejects.toThrow(AppError);
    });
  });

  describe('deletePost', () => {
    it('should delete post successfully', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content for deletion',
        author: testUserId
      });

      await postService.deletePost(post._id.toString(), testUserId);

      const deletedPost = await Post.findById(post._id);
      expect(deletedPost).toBeNull();
    });

    it('should throw error if user not owner', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content for the post',
        author: testUserId
      });

      const anotherUserId = '507f1f77bcf86cd799439011';

      await expect(
        postService.deletePost(post._id.toString(), anotherUserId)
      ).rejects.toThrow(AppError);
    });
  });
});
