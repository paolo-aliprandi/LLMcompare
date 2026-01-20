import 'dotenv/config';

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database
  dbHost: process.env.DB_HOST || 'localhost',
  dbPort: parseInt(process.env.DB_PORT || '5432', 10),
  dbName: process.env.DB_NAME || 'llmcompare',
  dbUser: process.env.DB_USER || 'postgres',
  dbPassword: process.env.DB_PASSWORD || 'postgres',
  
  // JWT
  jwtSecret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-change-in-production',
  jwtExpiresIn: '24h',
  jwtRefreshExpiresIn: '7d',
  
  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:8081',
  
  // Environment checks
  isDev: process.env.NODE_ENV !== 'production',
  isProd: process.env.NODE_ENV === 'production',
} as const;

export function validateConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (config.isProd) {
    if (config.jwtSecret === 'your-secret-key-change-in-production') {
      errors.push('JWT_SECRET must be set in production');
    }
    if (config.jwtRefreshSecret === 'your-refresh-secret-change-in-production') {
      errors.push('JWT_REFRESH_SECRET must be set in production');
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
