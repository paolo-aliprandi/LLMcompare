import express, { Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config, validateConfig } from './config';
import { pool } from './db/connection';
import authRoutes from './routes/auth';
import comparisonRoutes from './routes/comparisons';
import leaderboardRoutes from './routes/leaderboard';
import voteRoutes from './routes/votes';
import { runMigrations } from './db/migrate';

const app = express();

// Middleware
app.use(express.json());
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);
app.use(cookieParser());

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/comparisons', comparisonRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/votes', voteRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: any, req: Request, res: Response) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
async function start() {
  // Validate config
  const { valid, errors } = validateConfig();
  if (!valid) {
    console.error('Configuration errors:', errors);
    process.exit(1);
  }

  // Test database connection
  try {
    const client = await pool.connect();
    console.log('✅ Database connection successful');
    client.release();
  } catch (error) {
    console.error('❌ Failed to connect to database:', error);
    process.exit(1);
  }

  // Run migrations (create any missing tables)
  try {
    await runMigrations();
  } catch (err) {
    console.error('❌ Migrations failed:', err);
    process.exit(1);
  }

  app.listen(config.port, () => {
    console.log(`🚀 Server running on http://localhost:${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
