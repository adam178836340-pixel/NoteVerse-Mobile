# NoteVerse API Server

Backend service for NoteVerse - A modern note-taking application.

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: SQLite with Prisma ORM
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Zod
- **Password Hashing**: bcryptjs

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate
```

### Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
PORT=3001
NODE_ENV=development
```

### Running the Server

```bash
# Development mode (with hot reload)
npm run dev

# Production build
npm run build
npm start
```

## API Endpoints

### Authentication

#### Register
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

### Notes (All require authentication)

#### Get All Notes
```http
GET /notes
Authorization: Bearer <token>
```

#### Create Note
```http
POST /notes
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "My Note",
  "content": "Note content here",
  "keywords": "tag1, tag2"
}
```

#### Update Note
```http
PUT /notes/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated Title",
  "content": "Updated content",
  "keywords": "updated, tags"
}
```

#### Delete Note
```http
DELETE /notes/:id
Authorization: Bearer <token>
```

### Health Check
```http
GET /health
```

## Database Schema

### User
- `id` (String, UUID, Primary Key)
- `email` (String, Unique)
- `password` (String, Hashed)
- `createdAt` (DateTime)

### Note
- `id` (String, UUID, Primary Key)
- `userId` (String, Foreign Key)
- `title` (String)
- `content` (String)
- `keywords` (String, Optional)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

## Project Structure

```
server/
├── prisma/
│   └── schema.prisma       # Database schema
├── src/
│   ├── controllers/        # Request handlers
│   │   ├── authController.ts
│   │   └── notesController.ts
│   ├── middleware/         # Express middleware
│   │   └── auth.ts
│   ├── routes/            # API routes
│   │   ├── authRoutes.ts
│   │   └── notesRoutes.ts
│   ├── types/             # TypeScript types
│   │   └── index.ts
│   └── index.ts           # Main application entry
├── .env                   # Environment variables
├── package.json
└── tsconfig.json
```

## Development Tools

```bash
# Open Prisma Studio (database GUI)
npm run prisma:studio

# Generate Prisma client after schema changes
npm run prisma:generate

# Create a new migration
npm run prisma:migrate
```

## Security Features

- ✅ Password hashing with bcrypt
- ✅ JWT-based authentication
- ✅ CORS protection
- ✅ Input validation with Zod
- ✅ SQL injection protection (Prisma)
- ✅ Authorization checks for user-specific resources

## Notes

- The server runs on port 3001 by default
- JWT tokens expire after 7 days
- All note operations require authentication
- Users can only access their own notes
- Database uses cascade delete (deleting a user deletes their notes)

