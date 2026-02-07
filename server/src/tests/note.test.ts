import request from 'supertest';
import app from '../app';
import { prisma } from '../utils/prisma';

describe('Note API', () => {
  let token: string;
  let userId: string;
  let createdNoteId: string;
  const testUser = {
    email: `test-${Date.now()}@example.com`,
    password: 'password123',
    name: 'Test User'
  };

  beforeAll(async () => {
    // Register
    await request(app)
      .post('/auth/register')
      .send(testUser);
    
    // Login to get token
    const loginRes = await request(app)
      .post('/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password
      });

    token = loginRes.body.token;
    
    // Get user ID from database
    const user = await prisma.user.findUnique({
        where: { email: testUser.email }
    });
    userId = user?.id || '';
  });

  afterAll(async () => {
    if (userId) {
        // Delete notes first due to foreign key constraints
        await prisma.note.deleteMany({
            where: { userId: userId }
        });
        await prisma.user.delete({
            where: { id: userId }
        });
    }
    await prisma.$disconnect();
  });

  describe('POST /notes', () => {
    it('should create a new note', async () => {
      const res = await request(app)
        .post('/notes')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Test Note',
          content: 'This is a test note content',
          category: 'Work'
        });

      expect(res.status).toBe(201);
      expect(res.body.note).toHaveProperty('id');
      expect(res.body.note.title).toBe('Test Note');
      createdNoteId = res.body.note.id;
    });

    it('should fail without token', async () => {
      const res = await request(app)
        .post('/notes')
        .send({
          title: 'Test Note',
          content: 'This is a test note content'
        });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /notes', () => {
    it('should get all notes', async () => {
      const res = await request(app)
        .get('/notes')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.notes)).toBe(true);
      expect(res.body.notes.length).toBeGreaterThan(0);
    });
  });

  describe('GET /notes/:id', () => {
    it('should get a specific note', async () => {
      const res = await request(app)
        .get(`/notes/${createdNoteId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.note.id).toBe(createdNoteId);
      expect(res.body.note.title).toBe('Test Note');
    });
  });

  describe('PUT /notes/:id', () => {
    it('should update a note', async () => {
      const res = await request(app)
        .put(`/notes/${createdNoteId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Updated Test Note',
          content: 'Updated content'
        });

      expect(res.status).toBe(200);
      expect(res.body.note.title).toBe('Updated Test Note');
      expect(res.body.note.content).toBe('Updated content');
    });
  });

  describe('DELETE /notes/:id', () => {
    it('should delete a note', async () => {
      const res = await request(app)
        .delete(`/notes/${createdNoteId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    });

    it('should confirm deletion', async () => {
      const res = await request(app)
        .get(`/notes/${createdNoteId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });
});
