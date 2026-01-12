import request from 'supertest';
import { app } from '../../app';
import { StatusCodes } from 'http-status-codes';
import { Post } from '../../models/Post.model';

describe('Comment Integration Tests', () => {
  let accessToken: string;
  let userId: string;
  let postId: string;
  let commentId: string;
  let otherUserToken: string;
  let otherUserId: string;

  beforeAll(async () => {
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'commentauthor',
        email: 'commentauthor@example.com',
        password: 'password123'
      });

    accessToken = registerResponse.body.data.accessToken;
    userId = registerResponse.body.data.user._id;

    const otherUserResponse = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'othercommentuser',
        email: 'othercomment@example.com',
        password: 'password123'
      });

    otherUserToken = otherUserResponse.body.data.accessToken;
    otherUserId = otherUserResponse.body.data.user._id;

    const postResponse = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Post for Comments',
        content: 'This is a post to test comments'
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
          post: postId
        });

      expect(response.status).toBe(StatusCodes.CREATED);
      expect(response.body.success).toBe(true);
      expect(response.body.data.text).toBe('This is a test comment');

      const receivedPostId = typeof response.body.data.post === 'object'
        ? response.body.data.post._id
        : response.body.data.post;
      expect(receivedPostId).toBe(postId);

      const receivedAuthorId = typeof response.body.data.author === 'object'
        ? response.body.data.author._id
        : response.body.data.author;
      expect(receivedAuthorId).toBe(userId);

      commentId = response.body.data._id;
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/comments')
        .send({
          text: 'Unauthorized comment',
          post: postId
        });

      expect(response.status).toBe(StatusCodes.UNAUTHORIZED);
    });

    it('should return 400 for invalid data', async () => {
      const response = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          text: '',
          post: postId
        });

      expect(response.status).toBe(StatusCodes.BAD_REQUEST);
    });

    it('should return 404 for non-existent post', async () => {
      const response = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          text: 'Comment on non-existent post',
          post: '507f1f77bcf86cd799439011'
        });

      expect(response.status).toBe(StatusCodes.NOT_FOUND);
    });
  });

  describe('GET /api/comments/post/:postId', () => {
    it('should get all comments for a post', async () => {
      const response = await request(app)
        .get(`/api/comments/post/${postId}`);

      expect(response.status).toBe(StatusCodes.OK);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.comments)).toBe(true);
      expect(response.body.data.total).toBeGreaterThan(0);
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get(`/api/comments/post/${postId}`)
        .query({ page: 1, limit: 5 });

      expect(response.status).toBe(StatusCodes.OK);
      expect(response.body.data.page).toBe(1);
      expect(response.body.data.comments.length).toBeLessThanOrEqual(5);
    });
  });

  describe('GET /api/comments/:id', () => {
    it('should get comment by ID', async () => {
      const response = await request(app)
        .get(`/api/comments/${commentId}`);

      expect(response.status).toBe(StatusCodes.OK);
      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(commentId);
    });

    it('should return 404 for non-existent comment', async () => {
      const response = await request(app)
        .get('/api/comments/507f1f77bcf86cd799439011');

      expect(response.status).toBe(StatusCodes.NOT_FOUND);
    });
  });

  describe('PUT /api/comments/:id', () => {
    it('should update own comment', async () => {
      const response = await request(app)
        .put(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          text: 'Updated comment text'
        });

      expect(response.status).toBe(StatusCodes.OK);
      expect(response.body.success).toBe(true);
      expect(response.body.data.text).toBe('Updated comment text');
    });

    it('should return 403 when updating others comment', async () => {
      const response = await request(app)
        .put(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({
          text: 'Trying to update someone elses comment'
        });

      expect(response.status).toBe(StatusCodes.FORBIDDEN);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .put(`/api/comments/${commentId}`)
        .send({
          text: 'Unauthorized update'
        });

      expect(response.status).toBe(StatusCodes.UNAUTHORIZED);
    });
  });

  describe('DELETE /api/comments/:id', () => {
    it('should delete own comment', async () => {
      const newCommentResponse = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          text: 'Comment to be deleted',
          post: postId
        });

      const newCommentId = newCommentResponse.body.data._id;

      const response = await request(app)
        .delete(`/api/comments/${newCommentId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(StatusCodes.OK);
      expect(response.body.success).toBe(true);
    });

    it('should return 403 when deleting others comment', async () => {
      const response = await request(app)
        .delete(`/api/comments/${commentId}`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(response.status).toBe(StatusCodes.FORBIDDEN);
    });
  });
});
