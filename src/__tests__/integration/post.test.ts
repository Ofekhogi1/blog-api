import request from 'supertest';
import { createApp } from '../../app';
import { User } from '../../models/User.model';
import { Post } from '../../models/Post.model';
import { hashPassword } from '../../utils/password.util';

const app = createApp();

describe('Post Integration Tests', () => {
  let accessToken: string;
  let userId: string;

  beforeEach(async () => {
    // Register and login a user
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      });

    accessToken = registerResponse.body.data.accessToken;
    userId = registerResponse.body.data.user._id;
  });

  describe('POST /api/posts', () => {
    it('should create a new post', async () => {
      const response = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'My First Post',
          content: 'This is the content of my first post'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('My First Post');
      expect(response.body.data.author).toBeDefined();
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/posts')
        .send({
          title: 'Test Post',
          content: 'Test content here'
        });

      expect(response.status).toBe(401);
    });

    it('should return 400 for invalid data', async () => {
      const response = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'ab',
          content: 'short'
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/posts', () => {
    beforeEach(async () => {
      await Post.create({
        title: 'Post 1',
        content: 'Content for post 1',
        author: userId
      });
      await Post.create({
        title: 'Post 2',
        content: 'Content for post 2',
        author: userId
      });
    });

    it('should get all posts', async () => {
      const response = await request(app).get('/api/posts');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.posts).toHaveLength(2);
      expect(response.body.data.total).toBe(2);
    });

    it('should support pagination', async () => {
      const response = await request(app).get('/api/posts?page=1&limit=1');

      expect(response.status).toBe(200);
      expect(response.body.data.posts).toHaveLength(1);
      expect(response.body.data.pages).toBe(2);
    });
  });

  describe('GET /api/posts/:id', () => {
    it('should get post by ID', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content for this post',
        author: userId
      });

      const response = await request(app).get(`/api/posts/${post._id}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('Test Post');
    });

    it('should return 404 for non-existent post', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app).get(`/api/posts/${fakeId}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/posts/:id', () => {
    it('should update own post', async () => {
      const post = await Post.create({
        title: 'Original Title',
        content: 'Original content here',
        author: userId
      });

      const response = await request(app)
        .put(`/api/posts/${post._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Updated Title',
          content: 'Updated content'
        });

      expect(response.status).toBe(200);
      expect(response.body.data.title).toBe('Updated Title');
    });

    it('should return 403 when updating others post', async () => {
      const anotherUser = await User.create({
        username: 'another',
        email: 'another@example.com',
        password: await hashPassword('password')
      });

      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content for post',
        author: anotherUser._id
      });

      const response = await request(app)
        .put(`/api/posts/${post._id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Hacked Title'
        });

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content for the post',
        author: userId
      });

      const response = await request(app)
        .put(`/api/posts/${post._id}`)
        .send({
          title: 'New Title'
        });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/posts/:id', () => {
    it('should delete own post', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content to delete',
        author: userId
      });

      const response = await request(app)
        .delete(`/api/posts/${post._id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(204);

      const deletedPost = await Post.findById(post._id);
      expect(deletedPost).toBeNull();
    });

    it('should return 403 when deleting others post', async () => {
      const anotherUser = await User.create({
        username: 'another',
        email: 'another@example.com',
        password: await hashPassword('password')
      });

      const post = await Post.create({
        title: 'Test Post',
        content: 'Test content for the post',
        author: anotherUser._id
      });

      const response = await request(app)
        .delete(`/api/posts/${post._id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(403);
    });
  });
});
