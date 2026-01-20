# LLM Compare Backend API

Production-ready Node.js/Express backend with PostgreSQL for authentication and comparison history.

## Setup

### Prerequisites
- Node.js 18+ 
- PostgreSQL 12+

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Create `.env` File

Copy `.env.example` and configure:

```bash
cp .env.example .env
```

Update these values for your setup:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=llmcompare
DB_USER=postgres
DB_PASSWORD=your_password

JWT_SECRET=your-random-secret-key-min-32-chars
JWT_REFRESH_SECRET=your-random-refresh-secret-key-min-32-chars

CORS_ORIGIN=http://localhost:8081
```

### 3. Initialize Database

Create PostgreSQL database:
```bash
createdb llmcompare
```

Initialize tables:
```bash
npm run db:init
```

### 4. Start Development Server

```bash
npm run dev
```

Server will be available at `http://localhost:3001`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login with email/password
- `GET /api/auth/me` - Get current user (requires auth)
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout (requires auth)

### Comparisons
- `GET /api/comparisons` - Get user's comparisons (paginated)
- `POST /api/comparisons` - Save new comparison
- `GET /api/comparisons/:id` - Get single comparison
- `PUT /api/comparisons/:id` - Update comparison (vote, reveal)
- `DELETE /api/comparisons/:id` - Delete comparison
- `GET /api/comparisons/category/:category` - Filter by category
- `GET /api/comparisons/search/:query` - Search comparisons

### Leaderboard
- `GET /api/leaderboard/stats` - Overall model statistics
- `GET /api/leaderboard/category/:category` - Category-specific stats

## Authentication Flow

1. User signs up with email/password
2. Backend hashes password with bcrypt, stores in DB
3. Returns access token + refresh token
4. Refresh token stored as httpOnly cookie
5. Access token used in Authorization header for API calls
6. When access token expires, use refresh token to get new one

## Database Schema

### users
- `id` (UUID) - Primary key
- `email` (VARCHAR) - Unique email
- `username` (VARCHAR) - Unique username
- `password_hash` (VARCHAR) - Bcrypt hash
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### comparisons
- `id` (UUID) - Primary key
- `user_id` (UUID) - Foreign key to users
- `prompt` (TEXT) - The comparison prompt
- `category` (VARCHAR) - general, coding, reasoning, etc.
- `models` (VARCHAR[]) - Array of model IDs
- `answers` (JSONB) - Array of answers with content
- `voted_answer_id` (UUID) - Which answer was voted for
- `revealed` (BOOLEAN) - Whether models were revealed
- `notes` (TEXT) - User notes
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### sessions
- `id` (UUID)
- `user_id` (UUID) - Foreign key to users
- `refresh_token` (VARCHAR) - JWT refresh token
- `expires_at` (TIMESTAMP)
- `created_at` (TIMESTAMP)

## Security

- Passwords hashed with bcrypt (cost: 10)
- JWTs signed and verified
- Refresh tokens stored in httpOnly cookies
- CORS configured for specific origins
- All comparison data scoped to user
- SQL injection protected via parameterized queries

## Production Deployment

Before deploying to production:

1. Set strong JWT secrets in environment variables
2. Use PostgreSQL with SSL/TLS
3. Enable HTTPS only
4. Configure CORS with exact origin
5. Set NODE_ENV=production
6. Use connection pooling
7. Enable query logging (optional)
8. Set up automated backups

## Development

### Type Checking
```bash
npm run typecheck
```

### Build
```bash
npm run build
```

### Production Start
```bash
npm run start
```

## Troubleshooting

**"connect ECONNREFUSED 127.0.0.1:5432"**
- PostgreSQL not running. Start it: `brew services start postgresql` (macOS)

**"password authentication failed"**
- Check DB_USER and DB_PASSWORD in .env

**"JWT_SECRET is not set"**
- Set JWT_SECRET and JWT_REFRESH_SECRET in .env

**"CORS error"**
- Update CORS_ORIGIN in .env to match frontend URL
