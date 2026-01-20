@echo off
REM Quick setup script for LLM Compare backend (Windows)

setlocal enabledelayedexpansion

echo.
echo 🚀 LLM Compare Backend Setup
echo ================================
echo.

REM Check PostgreSQL
echo 📦 Checking PostgreSQL...
where psql >nul 2>nul
if errorlevel 1 (
    echo ❌ PostgreSQL not found. Please install PostgreSQL first:
    echo    Download from https://www.postgresql.org/download/windows/
    echo.
    echo After installation, add PostgreSQL to your PATH:
    echo    C:\Program Files\PostgreSQL\15\bin
    pause
    exit /b 1
)
echo ✅ PostgreSQL found

REM Create database
echo.
echo 🗄️  Creating database 'llmcompare'...
psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'llmcompare'" | find "1" >nul
if errorlevel 1 (
    psql -U postgres -c "CREATE DATABASE llmcompare"
    echo ✅ Database created
) else (
    echo ✅ Database already exists
)

REM Install dependencies
echo.
echo 📚 Installing Node dependencies...
call npm install
if errorlevel 1 (
    echo ❌ npm install failed
    pause
    exit /b 1
)
echo ✅ Dependencies installed

REM Initialize database
echo.
echo 🔧 Initializing database schema...
call npm run db:init
if errorlevel 1 (
    echo ❌ Database initialization failed
    echo Check your PostgreSQL password in .env
    pause
    exit /b 1
)
echo ✅ Database schema created

echo.
echo 🎉 Setup complete! Start the server with:
echo    npm run dev
echo.
pause
