import { Comment, IComment } from '../models/Comment.model';
import { Post } from '../models/Post.model';
import { AppError } from '../utils/error.util';
import { StatusCodes } from 'http-status-codes';

export interface CreateCommentDTO {
  text: string;
  postId: string;
}

export interface UpdateCommentDTO {
  text: string;
}

export class CommentService {
  async createComment(authorId: string, data: CreateCommentDTO): Promise<IComment> {
    const post = await Post.findById(data.postId);
    if (!post) {
      throw new AppError('Post not found', StatusCodes.NOT_FOUND);
    }

    const comment = await Comment.create({
      text: data.text,
      author: authorId,
      post: data.postId
    });

    return await comment.populate([
      { path: 'author', select: 'username email' },
      { path: 'post', select: 'title' }
    ]);
  }

  async getCommentsByPost(postId: string, page: number = 1, limit: number = 20): Promise<{
    comments: IComment[];
    total: number;
    page: number;
    pages: number;
  }> {
    const skip = (page - 1) * limit;

    const [comments, total] = await Promise.all([
      Comment.find({ post: postId })
        .populate('author', 'username email')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Comment.countDocuments({ post: postId })
    ]);

    return {
      comments,
      total,
      page,
      pages: Math.ceil(total / limit)
    };
  }

  async getCommentById(commentId: string): Promise<IComment> {
    const comment = await Comment.findById(commentId)
      .populate('author', 'username email')
      .populate('post', 'title');

    if (!comment) {
      throw new AppError('Comment not found', StatusCodes.NOT_FOUND);
    }

    return comment;
  }

  async updateComment(commentId: string, authorId: string, data: UpdateCommentDTO): Promise<IComment> {
    const comment = await Comment.findById(commentId);

    if (!comment) {
      throw new AppError('Comment not found', StatusCodes.NOT_FOUND);
    }

    if (comment.author.toString() !== authorId) {
      throw new AppError('Not authorized to update this comment', StatusCodes.FORBIDDEN);
    }

    comment.text = data.text;
    await comment.save();

    return await comment.populate([
      { path: 'author', select: 'username email' },
      { path: 'post', select: 'title' }
    ]);
  }

  async deleteComment(commentId: string, authorId: string): Promise<void> {
    const comment = await Comment.findById(commentId);

    if (!comment) {
      throw new AppError('Comment not found', StatusCodes.NOT_FOUND);
    }

    if (comment.author.toString() !== authorId) {
      throw new AppError('Not authorized to delete this comment', StatusCodes.FORBIDDEN);
    }

    await comment.deleteOne();
  }
}
