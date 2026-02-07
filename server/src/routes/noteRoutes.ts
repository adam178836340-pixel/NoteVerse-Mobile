import { Router } from 'express';
import {
  createNote,
  getNotes,
  getNote,
  updateNote,
  deleteNote,
  syncNotes,
} from '../controllers/noteController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// All note routes require authentication
router.use(authMiddleware);

router.post('/', createNote);
router.get('/', getNotes);
router.get('/:id', getNote);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);
router.post('/sync', syncNotes);

export default router;
