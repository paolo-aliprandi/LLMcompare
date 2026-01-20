#!/bin/bash
# Quick setup script for LLM Compare backend

set -e

echo "🚀 LLM Compare Backend Setup"
echo "================================"

# Check PostgreSQL
echo "📦 Checking PostgreSQL..."
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL not found. Please install PostgreSQL first:"
    echo "   macOS: brew install postgresql && brew services start postgresql"
    echo "   Linux: sudo apt-get install postgresql"
    echo "   Windows: Download from https://www.postgresql.org/download/windows/"
    exit 1
fi
echo "✅ PostgreSQL found"

# Create database
echo "🗄️  Creating database 'llmcompare'..."
psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'llmcompare'" | grep -q 1 || psql -U postgres -c "CREATE DATABASE llmcompare"
echo "✅ Database created/exists"

# Install dependencies
echo "📚 Installing Node dependencies..."
npm install
echo "✅ Dependencies installed"

# Initialize database
echo "🔧 Initializing database schema..."
npm run db:init
echo "✅ Database schema created"

echo ""
echo "🎉 Setup complete! Start the server with:"
echo "   npm run dev"
echo ""
