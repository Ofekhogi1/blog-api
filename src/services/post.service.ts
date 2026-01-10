import { Post, IPost } from '../models/Post.model';
import { Comment } from '../models/Comment.model';
import { AppError } from '../utils/error.util';
import { StatusCodes } from 'http-status-codes';

export interface CreatePostDTO {
  title: string;
  content: string;
}

export interface UpdatePostDTO {
  title?: string;
  content?: string;
}

export class PostService {
  /**
   * Create a new post
   * @param authorId - ID of the user creating the post
   * @param data - Post data
   * @returns Created post with author populated
   */
  async createPost(authorId: string, data: CreatePostDTO): Promise<IPost> {
    const post = await Post.create({
      ...data,
      author: authorId
    });

    return await post.populate('author', 'username email');
  }

  /**
   * Get all posts with pagination and optional filtering
   * @param page - Page number
   * @param limit - Items per page
   * @param authorId - Optional filter by author ID
   * @returns Paginated posts
   */
  async getAllPosts(
    page: number = 1,
    limit: number = 10,
    authorId?: string
  ): Promise<{
    posts: IPost[];
    total: number;
    page: number;
    pages: number;
  }> {
    const skip = (page - 1) * limit;
    const filter = authorId ? { author: authorId } : {};

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .populate('author', 'username email')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Post.countDocuments(filter)
    ]);

    return {
      posts,
      total,
      page,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Get a post by ID
   * @param postId - Post ID
   * @returns Post with author populated
   * @throws AppError if post not found
   */
  async getPostById(postId: string): Promise<IPost> {
    const post = await Post.findById(postId).populate('author', 'username email');

    if (!post) {
      throw new AppError('Post not found', StatusCodes.NOT_FOUND);
    }

    return post;
  }

  /**
   * Update a post
   * @param postId - Post ID
   * @param authorId - ID of the user updating the post
   * @param data - Update data
   * @returns Updated post
   * @throws AppError if post not found or user not authorized
   */
  async updatePost(postId: string, authorId: string, data: UpdatePostDTO): Promise<IPost> {
    const post = await Post.findById(postId);

    if (!post) {
      throw new AppError('Post not found', StatusCodes.NOT_FOUND);
    }

    // Check ownership
    if (post.author.toString() !== authorId) {
      throw new AppError('Not authorized to update this post', StatusCodes.FORBIDDEN);
    }

    Object.assign(post, data);
    await post.save();

    return await post.populate('author', 'username email');
  }

  /**
   * Delete a post
   * @param postId - Post ID
   * @param authorId - ID of the user deleting the post
   * @throws AppError if post not found or user not authorized
   */
  async deletePost(postId: string, authorId: string): Promise<void> {
    const post = await Post.findById(postId);

    if (!post) {
      throw new AppError('Post not found', StatusCodes.NOT_FOUND);
    }

    // Check ownership
    if (post.author.toString() !== authorId) {
      throw new AppError('Not authorized to delete this post', StatusCodes.FORBIDDEN);
    }

    // Delete associated comments
    await Comment.deleteMany({ post: postId });

    await post.deleteOne();
  }
}
