import { Request, Response, NextFunction } from 'express';
import { CommentService } from '../services/comment.service';
import { StatusCodes } from 'http-status-codes';

const commentService = new CommentService();

export class CommentController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const comment = await commentService.createComment(req.user!.userId, req.body);
      res.status(StatusCodes.CREATED).json({ success: true, data: comment });
    } catch (error) {
      next(error);
    }
  }

  async getByPost(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const result = await commentService.getCommentsByPost(req.params.postId as string, page, limit);
      res.status(StatusCodes.OK).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const comment = await commentService.getCommentById(req.params.id as string);
      res.status(StatusCodes.OK).json({ success: true, data: comment });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const comment = await commentService.updateComment(req.params.id as string, req.user!.userId, req.body);
      res.status(StatusCodes.OK).json({ success: true, data: comment });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await commentService.deleteComment(req.params.id as string, req.user!.userId);
      res.status(StatusCodes.NO_CONTENT).send();
    } catch (error) {
      next(error);
    }
  }
}
