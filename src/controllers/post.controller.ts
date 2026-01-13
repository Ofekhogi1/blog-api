import { Request, Response, NextFunction } from 'express';
import { PostService } from '../services/post.service';
import { StatusCodes } from 'http-status-codes';

const postService = new PostService();

export class PostController {
  /**
   * Create a new post
   * @route POST /api/posts
   */
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const post = await postService.createPost(req.user!.userId, req.body);

      res.status(StatusCodes.CREATED).json({
        success: true,
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all posts
   * @route GET /api/posts
   */
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const authorId = req.query.authorId as string;

      const result = await postService.getAllPosts(page, limit, authorId);

      res.status(StatusCodes.OK).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get post by ID
   * @route GET /api/posts/:id
   */
  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const post = await postService.getPostById(req.params.id as string);

      res.status(StatusCodes.OK).json({
        success: true,
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update post
   * @route PUT /api/posts/:id
   */
  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const post = await postService.updatePost(
        req.params.id as string,
        req.user!.userId,
        req.body
      );

      res.status(StatusCodes.OK).json({
        success: true,
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete post
   * @route DELETE /api/posts/:id
   */
  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await postService.deletePost(req.params.id as string, req.user!.userId);

      res.status(StatusCodes.NO_CONTENT).send();
    } catch (error) {
      next(error);
    }
  }
}
