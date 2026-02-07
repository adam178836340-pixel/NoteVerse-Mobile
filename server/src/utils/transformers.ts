/**
 * Data transformation utilities
 */

/**
 * Transform note data from database format to API format
 */
export const transformNote = (note: any) => ({
  ...note,
  keywords: note.keywords
    ? typeof note.keywords === 'string'
      ? JSON.parse(note.keywords)
      : note.keywords
    : [],
  price: note.price ? parseFloat(note.price.toString()) : null,
});

/**
 * Transform user data to safe public format (exclude sensitive fields)
 */
export const transformUser = (user: any) => ({
  id: user.id,
  email: user.email,
  username: user.username,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  // Exclude password, resetToken, etc.
});

/**
 * Serialize keywords for database storage
 */
export const serializeKeywords = (keywords?: string[] | null): string | null => {
  if (!keywords || keywords.length === 0) return null;
  return JSON.stringify(keywords);
};

/**
 * Deserialize keywords from database
 */
export const deserializeKeywords = (keywords: string | null): string[] => {
  if (!keywords) return [];
  try {
    return JSON.parse(keywords);
  } catch {
    return [];
  }
};
