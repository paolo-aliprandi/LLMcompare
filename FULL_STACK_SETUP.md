# LLM Compare - Full Stack Setup Guide

Complete guide to set up the full-stack LLM Compare application with Node.js/Express backend and PostgreSQL database.

## Architecture Overview

```
Frontend (React + TypeScript)  ←→  Express API  ←→  PostgreSQL
(Port 8081)                       (Port 3001)
├── Authentication
├── Comparison UI
├── Leaderboards
└── History

Backend provides:
├── User auth (signup/login/logout)
├── JWT token management
├── Comparison storage
├── Leaderboard aggregation
└── Data persistence
```

## Prerequisites

- Node.js 18+ (`node --version`)
- PostgreSQL 12+ (`psql --version`)
- npm or yarn
- Git

## Step 1: PostgreSQL Setup

### macOS (Homebrew)
```bash
brew install postgresql
brew services start postgresql
createdb llmcompare
```

### Windows (PostgreSQL Installer)
1. Download from https://www.postgresql.org/download/windows/
2. Run installer, remember the password
3. Add `postgres` to PATH
4. Create database:
```bash
psql -U postgres -c "CREATE DATABASE llmcompare;"
```

### Linux (Ubuntu/Debian)
```bash
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres createdb llmcompare
```

### Verify Connection
```bash
psql -U postgres -d llmcompare -c "\dt"
```

---

## Step 2: Backend Setup

### Install Dependencies

```bash
cd server
npm install
```

### Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=3001
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=llmcompare
DB_USER=postgres
DB_PASSWORD=your_postgres_password

JWT_SECRET=your-super-secret-key-min-32-chars-change-this
JWT_REFRESH_SECRET=your-super-secret-refresh-min-32-chars

CORS_ORIGIN=http://localhost:8081
```

### Initialize Database Tables

```bash
npm run db:init
```

You should see: `✅ Database tables created successfully`

### Start Backend Server

```bash
npm run dev
```

Expected output:
```
✅ Database connection successful
🚀 Server running on http://localhost:3001
Environment: development
```

---

## Step 3: Frontend Setup

### Install Dependencies

```bash
cd ..
npm install
```

### Update Environment (if needed)

Check `.env.local` has:
```env
VITE_API_URL=http://localhost:3001/api
VITE_OPENAI_API_KEY=sk-...
VITE_ANTHROPIC_API_KEY=sk-ant-...
```

### Start Frontend Dev Server

```bash
npm run dev
```

Expected output:
```
VITE v5.0.0  ready in 234 ms

➜  Local:   http://localhost:8081/
```

---

## Step 4: Test the Full Flow

### 1. Open the App
Visit `http://localhost:8081` in your browser

### 2. Sign Up
1. Click "Get Started" button
2. Fill in:
   - Email: `test@example.com`
   - Username: `testuser`
   - Password: `password123` (min 8 chars)
3. Click "Sign Up"

You should be logged in and see the comparison interface.

### 3. Run a Comparison
1. Enter a prompt: `Compare these code snippets`
2. Select models (GPT-4, Claude 3.5)
3. Select category: `coding`
4. Click "Compare"

Wait for responses, then vote for the better answer.

### 4. Check History
1. Click "History" button
2. See your comparison saved with timestamp
3. Search or filter by category

### 5. View Leaderboard
1. Click "Leaderboard" button
2. See aggregated model rankings
3. View category-specific stats

---

## Troubleshooting

### Backend Issues

**"connect ECONNREFUSED 127.0.0.1:5432"**
- PostgreSQL not running
- Start it:
  - macOS: `brew services start postgresql`
  - Linux: `sudo systemctl start postgresql`
  - Windows: Check Services app

**"Database already exists"**
- Drop and recreate:
  ```bash
  psql -U postgres -c "DROP DATABASE llmcompare;"
  psql -U postgres -c "CREATE DATABASE llmcompare;"
  npm run db:init
  ```

**"relation \"users\" does not exist"**
- Initialize database:
  ```bash
  npm run db:init
  ```

### Frontend Issues

**"CORS error" or "Failed to fetch"**
- Ensure backend is running on port 3001
- Check CORS_ORIGIN in backend .env
- Vite proxy in vite.config.ts is set up correctly

**API calls not working**
- Open DevTools → Network tab
- Check if requests go to `http://localhost:3001/api`
- Check if backend server is running

**Token not persisting**
- Check browser's Application → Cookies
- Should see httpOnly cookie `refreshToken`
- Check localStorage for `accessToken`

---

## Development Workflow

### Terminal 1: Backend
```bash
cd server
npm run dev
```

### Terminal 2: Frontend
```bash
npm run dev
```

### Terminal 3: Database Admin (optional)
```bash
psql -U postgres -d llmcompare
\dt              # List tables
SELECT * FROM users;  # Query users
```

---

## Useful Commands

### Backend
```bash
npm run build      # Build for production
npm run typecheck  # Check TypeScript errors
npm run db:init    # Initialize database
npm run db:reset   # Reset database (drop all data)
```

### Frontend
```bash
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Check linting
```

### Database (psql)
```sql
-- Connect
psql -U postgres -d llmcompare

-- List all tables
\dt

-- View users
SELECT id, username, email, created_at FROM users;

-- View comparisons for a user
SELECT prompt, category, created_at FROM comparisons WHERE user_id = 'user-uuid';

-- Delete all data (careful!)
DELETE FROM comparisons;
DELETE FROM users;

-- Exit
\q
```

---

## Production Deployment

### Prerequisites
- Heroku, Railway, DigitalOcean, AWS, or similar
- PostgreSQL service (managed or self-hosted)
- Node.js hosting

### Environment Variables to Set

Backend:
```
NODE_ENV=production
PORT=3001
DB_HOST=...
DB_PORT=5432
DB_NAME=llmcompare
DB_USER=...
DB_PASSWORD=...
JWT_SECRET=<generate-random-secret>
JWT_REFRESH_SECRET=<generate-random-secret>
CORS_ORIGIN=https://yourdomain.com
```

Frontend:
```
VITE_API_URL=https://yourdomain.com/api
VITE_OPENAI_API_KEY=...
VITE_ANTHROPIC_API_KEY=...
```

### Build Commands

Backend:
```bash
npm run build
npm start
```

Frontend:
```bash
npm run build
# Deploy dist/ folder as static site
```

---

## Next Steps

1. ✅ Database running
2. ✅ Backend API running
3. ✅ Frontend dev server running
4. Test signup/login flow
5. Run a comparison
6. Check database: `SELECT * FROM comparisons;`
7. Customize styling (Tailwind)
8. Add more models to DEFAULT_MODELS
9. Deploy to production

---

## Support

### Common Questions

**Q: Can I run frontend and backend on same port?**
A: Vite proxy in vite.config.ts routes `/api` to backend

**Q: How do I reset all data?**
A: `npm run db:reset` in server directory (drops all tables and recreates)

**Q: Where are comparisons stored?**
A: PostgreSQL database `llmcompare.comparisons` table

**Q: How long do sessions last?**
A: Access tokens: 24 hours, Refresh tokens: 7 days

**Q: Can I use SQLite instead of PostgreSQL?**
A: Update connection in `server/src/db/connection.ts` to use `sqlite3` instead of `pg`

---

## Architecture Files Reference

### Frontend
- `src/lib/api-client.ts` - API wrapper
- `src/lib/auth.ts` - Auth service using API
- `src/lib/history.ts` - History service using API
- `src/lib/auth-context.tsx` - React context
- `.env.local` - Frontend config

### Backend
- `server/src/config.ts` - Config validation
- `server/src/db/connection.ts` - Database setup
- `server/src/db/init.ts` - Database initialization
- `server/src/services/AuthService.ts` - Auth logic
- `server/src/services/ComparisonService.ts` - Comparison logic
- `server/src/routes/auth.ts` - Auth endpoints
- `server/src/routes/comparisons.ts` - Comparison endpoints
- `server/src/routes/leaderboard.ts` - Leaderboard endpoints
- `server/.env` - Backend config

Enjoy! 🚀
