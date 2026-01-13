import request from 'supertest';
import { createApp } from '../../app';
import { Application } from 'express';

describe('Comment Integration Tests', () => {
  let app: Application;
  let accessToken: string;
  let userId: string;
  let postId: string;

  beforeAll(() => {
    app = createApp();
  });

  beforeEach(async () => {
    // Register and login a user
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'commenter',
        email: 'commenter@example.com',
        password: 'password123'
      });

    accessToken = registerResponse.body.data.accessToken;
    userId = registerResponse.body.data.user._id;

    // Create a post
    const postResponse = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Test Post for Comments',
        content: 'This post will have comments'
      });

    postId = postResponse.body.data._id;
  });

  describe('POST /api/comments', () => {
    it('should create a new comment', async () => {
      const response = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          text: 'This is a test comment',
          postId: postId
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.text).toBe('This is a test comment');
      // Post might be populated as object or string
      const receivedPostId = typeof response.body.data.post === 'object'
        ? response.body.data.post._id
        : response.body.data.post;
      expect(receivedPostId).toBe(postId);
      // Author might be populated as object or string
      const receivedAuthorId = typeof response.body.data.author === 'object'
        ? response.body.data.author._id
        : response.body.data.author;
      expect(receivedAuthorId).toBe(userId);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/comments')
        .send({
          text: 'This comment will fail',
          postId: postId
        });

      expect(response.status).toBe(401);
    });

    it('should return 400 for invalid data', async () => {
      const response = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          text: '', // Empty text
          postId: postId
        });

      expect(response.status).toBe(400);
    });

    it('should return 404 for non-existent post', async () => {
      const response = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          text: 'Comment on non-existent post',
          postId: '507f1f77bcf86cd799439011'
        });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/comments/post/:postId', () => {
    beforeEach(async () => {
      // Create some comments
      await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ text: 'First comment', postId: postId });

      await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ text: 'Second comment', postId: postId });
    });

    it('should get all comments for a post', async () => {
      const response = await request(app)
        .get(`/api/comments/post/${postId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.comments).toHaveLength(2);
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get(`/api/comments/post/${postId}`)
        .query({ page: 1, limit: 1 });

      expect(response.status).toBe(200);
      expect(response.body.data.comments).toHaveLength(1);
      expect(response.body.data.total).toBe(2);
    });
  });

  describe('GET /api/comments/:id', () => {
    let commentId: string;

    beforeEach(async () => {
      const createResponse = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ text: 'Test comment', postId: postId });

      commentId = createResponse.body.data._id;
    });

    it('should get comment by ID', async () => {
      const response = await request(app)
        .get(`/api/comments/${commentId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(commentId);
    });

    it('should return 404 for non-existent comment', async () => {
      const response = await request(app)
        .get('/api/comments/507f1f77bcf86cd799439011');

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/comments/:id', () => {
    let commentId: string;

    beforeEach(async () => {
      const createResponse = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ text: 'Original comment', postId: postId });

      commentId = createResponse.body.data._id;
    });

    it('should update own comment', async () => {
      const response = await request(app)
        .put(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ text: 'Updated comment text' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.text).toBe('Updated comment text');
    });

    it('should return 403 when updating others comment', async () => {
      // Create another user
      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'otheruser',
          email: 'other@example.com',
          password: 'password123'
        });

      const otherToken = otherUserResponse.body.data.accessToken;

      const response = await request(app)
        .put(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ text: 'Trying to update' });

      expect(response.status).toBe(403);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .put(`/api/comments/${commentId}`)
        .send({ text: 'Update without auth' });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/comments/:id', () => {
    let commentId: string;

    beforeEach(async () => {
      const createResponse = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ text: 'Comment to delete', postId: postId });

      commentId = createResponse.body.data._id;
    });

    it('should delete own comment', async () => {
      const response = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(204);

      // Verify comment is deleted
      const getResponse = await request(app)
        .get(`/api/comments/${commentId}`);

      expect(getResponse.status).toBe(404);
    });

    it('should return 403 when deleting others comment', async () => {
      // Create another user
      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'otheruser2',
          email: 'other2@example.com',
          password: 'password123'
        });

      const otherToken = otherUserResponse.body.data.accessToken;

      const response = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(response.status).toBe(403);
    });
  });
});
