import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../types/index';
import { createNoteSchema, updateNoteSchema } from '../utils/validators';
import { transformNote, serializeKeywords } from '../utils/transformers';
import { checkNoteOwnership } from '../utils/permissions';

/**
 * Create a new note
 */
export const createNote = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const { title, content, keywords, isPublic, isPremium, price } = createNoteSchema.parse(req.body);

  const note = await prisma.note.create({
    data: {
      title,
      content,
      keywords: serializeKeywords(keywords),
      isPublic: isPublic ?? false,
      isPremium: isPremium ?? false,
      price: price ?? null,
      userId,
    },
  });

  res.status(201).json({
    note: transformNote(note),
  });
};

/**
 * Get all notes for current user
 */
export const getNotes = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;

  const notes = await prisma.note.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({
    notes: notes.map(transformNote),
  });
};

/**
 * Get a single note by ID
 */
export const getNote = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const noteId = req.params.id as string;

  const note = await checkNoteOwnership(noteId, userId);

  res.json({
    note: transformNote(note),
  });
};

/**
 * Update a note
 */
export const updateNote = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const noteId = req.params.id as string;
  const data = updateNoteSchema.parse(req.body);

  // Check ownership
  await checkNoteOwnership(noteId, userId);

  const note = await prisma.note.update({
    where: { id: noteId },
    data: {
      ...data,
      keywords: data.keywords !== undefined ? serializeKeywords(data.keywords) : undefined,
    },
  });

  res.json({
    note: transformNote(note),
  });
};

/**
 * Delete a note
 */
export const deleteNote = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const noteId = req.params.id as string;

  // Check ownership
  await checkNoteOwnership(noteId, userId);

  await prisma.note.delete({ where: { id: noteId } });

  res.json({ success: true, message: 'Note deleted successfully' });
};

/**
 * Sync notes between client and server
 */
export const syncNotes = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const { notes, lastSyncTime } = req.body;

  // Get server notes updated after lastSyncTime
  const serverNotes = await prisma.note.findMany({
    where: {
      userId,
      updatedAt: lastSyncTime ? { gt: new Date(lastSyncTime) } : undefined,
    },
  });

  // Upsert client notes
  const upsertPromises = notes.map((note: any) =>
    prisma.note.upsert({
      where: { id: note.id },
      update: {
        title: note.title,
        content: note.content,
        keywords: serializeKeywords(note.keywords),
        updatedAt: new Date(note.updatedAt),
      },
      create: {
        id: note.id,
        title: note.title,
        content: note.content,
        keywords: serializeKeywords(note.keywords),
        userId,
        updatedAt: new Date(note.updatedAt),
      },
    })
  );

  await Promise.all(upsertPromises);

  res.json({
    serverNotes: serverNotes.map(transformNote),
    syncTime: new Date().toISOString(),
  });
};
