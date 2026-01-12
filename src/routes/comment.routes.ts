import { Router } from 'express';
import { CommentController } from '../controllers/comment.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createCommentValidator, updateCommentValidator } from '../validators/comment.validator';

const router = Router();
const commentController = new CommentController();

router.get('/post/:postId', commentController.getByPost.bind(commentController));
router.get('/:id', commentController.getById.bind(commentController));
router.post('/', authenticate, validate(createCommentValidator), commentController.create.bind(commentController));
router.put('/:id', authenticate, validate(updateCommentValidator), commentController.update.bind(commentController));
router.delete('/:id', authenticate, commentController.delete.bind(commentController));

export default router;
