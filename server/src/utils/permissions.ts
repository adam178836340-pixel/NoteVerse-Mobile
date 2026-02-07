import { prisma } from './prisma';
import { NotFoundError, ForbiddenError } from './errors';

/**
 * Check if user owns a note
 */
export const checkNoteOwnership = async (noteId: string, userId: string) => {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
  });

  if (!note) {
    throw new NotFoundError('Note not found or you do not have permission to access it');
  }

  return note;
};

/**
 * Check if note exists and is public (for explore/purchase features)
 */
export const checkNoteAccess = async (noteId: string, userId?: string) => {
  const note = await prisma.note.findUnique({
    where: { id: noteId },
  });

  if (!note) {
    throw new NotFoundError('Note not found');
  }

  // Owner always has access
  if (userId && note.userId === userId) {
    return note;
  }

  // Check if note is public
  if (!note.isPublic) {
    throw new ForbiddenError('This note is private');
  }

  return note;
};

/**
 * Check if user owns a connection
 */
export const checkConnectionOwnership = async (connectionId: string, userId: string) => {
  const connection = await prisma.connection.findFirst({
    where: {
      id: connectionId,
      sourceNote: { userId }
    },
    include: {
      sourceNote: true
    }
  });

  if (!connection) {
    throw new NotFoundError('Connection not found or you do not have permission to access it');
  }

  return connection;
};
