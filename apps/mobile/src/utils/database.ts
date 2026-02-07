import * as SQLite from 'expo-sqlite';

export interface Note {
  id: number;
  title: string;
  content: string;
  keywords: string;
  createdAt: string;
  updatedAt: string;
}

export type NoteInput = Omit<Note, 'id' | 'createdAt' | 'updatedAt'>;
export type NoteUpdate = Partial<NoteInput>;

let db: SQLite.SQLiteDatabase | null = null;

export const initDatabase = async (): Promise<void> => {
  try {
    db = await SQLite.openDatabaseAsync('noteverse.db');

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        keywords TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

export const createNote = async (note: NoteInput): Promise<Note> => {
  if (!db) throw new Error('Database not initialized');

  const now = new Date().toISOString();

  const result = await db.runAsync(
    'INSERT INTO notes (title, content, keywords, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)',
    [note.title, note.content, note.keywords, now, now]
  );

  return {
    id: result.lastInsertRowId,
    ...note,
    createdAt: now,
    updatedAt: now,
  };
};

export const getNotes = async (): Promise<Note[]> => {
  if (!db) throw new Error('Database not initialized');

  const result = await db.getAllAsync<Note>(
    'SELECT * FROM notes ORDER BY updatedAt DESC'
  );

  return result;
};

export const getNote = async (id: number): Promise<Note | null> => {
  if (!db) throw new Error('Database not initialized');

  const result = await db.getFirstAsync<Note>(
    'SELECT * FROM notes WHERE id = ?',
    [id]
  );

  return result || null;
};

export const updateNote = async (id: number, updates: NoteUpdate): Promise<Note | null> => {
  if (!db) throw new Error('Database not initialized');

  const now = new Date().toISOString();
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.content !== undefined) {
    fields.push('content = ?');
    values.push(updates.content);
  }
  if (updates.keywords !== undefined) {
    fields.push('keywords = ?');
    values.push(updates.keywords);
  }

  if (fields.length === 0) {
    return getNote(id);
  }

  fields.push('updatedAt = ?');
  values.push(now);
  values.push(id);

  await db.runAsync(
    `UPDATE notes SET ${fields.join(', ')} WHERE id = ?`,
    values
  );

  return getNote(id);
};

export const deleteNote = async (id: number): Promise<void> => {
  if (!db) throw new Error('Database not initialized');

  await db.runAsync('DELETE FROM notes WHERE id = ?', [id]);
};
