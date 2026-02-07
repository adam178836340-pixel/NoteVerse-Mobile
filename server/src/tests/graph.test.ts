import request from 'supertest';
import app from '../app';
import { prisma } from '../utils/prisma';

describe('Graph API', () => {
  let token: string;
  let userId: string;
  let note1Id: string;
  let note2Id: string;

  const testUser = {
    email: `graph-test-${Date.now()}@example.com`,
    password: 'password123',
    name: 'Graph Test User'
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

    // Get user ID
    const user = await prisma.user.findUnique({
        where: { email: testUser.email }
    });
    userId = user?.id || '';
  });

  afterAll(async () => {
    if (userId) {
      await prisma.connection.deleteMany({
        where: {
          OR: [
            { sourceNote: { userId } },
            { targetNote: { userId } }
          ]
        }
      });
      await prisma.graphNode.deleteMany({
        where: { note: { userId } }
      });
      await prisma.note.deleteMany({ where: { userId } });
      await prisma.user.delete({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it('should create two similar notes', async () => {
    // Note 1
    const res1 = await request(app)
      .post('/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Artificial Intelligence Basics',
        content: 'AI is transforming the world with machine learning and neural networks.',
        keywords: ['AI', 'Machine Learning'],
        isPublic: true
      });
    expect(res1.status).toBe(201);
    note1Id = res1.body.note.id;

    // Note 2
    const res2 = await request(app)
      .post('/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Machine Learning Deep Dive',
        content: 'Deep learning is a subset of machine learning involving neural networks.',
        keywords: ['AI', 'Machine Learning', 'Deep Learning'],
        isPublic: true
      });
    expect(res2.status).toBe(201);
    note2Id = res2.body.note.id;
  });

  it('should auto-generate connections based on similarity', async () => {
    const res = await request(app)
      .post('/connections/auto-generate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        threshold: 0.1 // Low threshold to ensure connection
      });

    expect(res.status).toBe(200);
    expect(res.body.generated).toBeGreaterThan(0);

    // Verify connection exists in DB or response
    const connection = res.body.connections.find((c: any) =>
      (c.sourceNoteId === note1Id && c.targetNoteId === note2Id) ||
      (c.sourceNoteId === note2Id && c.targetNoteId === note1Id)
    );
    expect(connection).toBeDefined();
  });

  it('should save graph layout coordinates', async () => {
    const layoutData = {
      nodes: [
        { noteId: note1Id, x: 100, y: 200 },
        { noteId: note2Id, x: 300, y: 400 }
      ]
    };

    const res = await request(app)
      .post('/connections/layout')
      .set('Authorization', `Bearer ${token}`)
      .send(layoutData);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Graph layout saved');
  });

  it('should retrieve graph with coordinates and connections', async () => {
    const res = await request(app)
      .get(`/connections/graph/${userId}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('nodes');
    expect(res.body).toHaveProperty('edges');

    // Check nodes have coordinates
    const node1 = res.body.nodes.find((n: any) => n.id === note1Id);
    const node2 = res.body.nodes.find((n: any) => n.id === note2Id);

    expect(node1).toBeDefined();
    expect(node1.x).toBe(100);
    expect(node1.y).toBe(200);

    expect(node2).toBeDefined();
    expect(node2.x).toBe(300);
    expect(node2.y).toBe(400);

    // Check edges exist
    const edge = res.body.edges.find((e: any) =>
      (e.source === note1Id && e.target === note2Id) ||
      (e.source === note2Id && e.target === note1Id)
    );
    expect(edge).toBeDefined();
  });
});
