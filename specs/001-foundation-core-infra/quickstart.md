# Quickstart Guide: Foundation and Core Infrastructure

**Date**: 2025-01-27  
**Feature**: 001-foundation-core-infra  
**Purpose**: Get the Zintli food service platform up and running locally

## Prerequisites

### Required Software
- **Node.js**: 18.0 or higher
- **npm**: 9.0 or higher (comes with Node.js)
- **PostgreSQL**: 14.0 or higher
- **Redis**: 6.0 or higher
- **Git**: 2.30 or higher

### Development Tools (Recommended)
- **VS Code**: With TypeScript, React Native, and Docker extensions
- **Postman**: For API testing
- **DBeaver**: For database management
- **RedisInsight**: For Redis management

## Quick Setup (5 minutes)

### 1. Clone and Install

```bash
# Clone the repository
git clone https://github.com/zintli/platform.git
cd platform

# Install dependencies for all packages
npm install

# Install dependencies for each package
cd api && npm install
cd ../mobile && npm install
cd ../web && npm install
cd ../shared && npm install
```

### 2. Database Setup

```bash
# Start PostgreSQL and Redis (using Docker)
docker-compose up -d postgres redis

# Or start manually:
# PostgreSQL: brew services start postgresql (macOS) or systemctl start postgresql (Linux)
# Redis: brew services start redis (macOS) or systemctl start redis (Linux)

# Create database
createdb zintli_dev

# Run migrations
cd api
npm run db:migrate
npm run db:seed
```

### 3. Environment Configuration

```bash
# Copy environment files
cp api/.env.example api/.env
cp mobile/.env.example mobile/.env
cp web/.env.example web/.env

# Edit the configuration files with your settings
# See Environment Variables section below
```

### 4. Start Development Servers

```bash
# Terminal 1: Start API server
cd api
npm run dev

# Terminal 2: Start mobile app (iOS)
cd mobile
npm run ios

# Terminal 3: Start mobile app (Android)
cd mobile
npm run android

# Terminal 4: Start web app
cd web
npm run dev
```

## Environment Variables

### API (.env)
```env
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/zintli_dev
REDIS_URL=redis://localhost:6379

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here
JWT_EXPIRES_IN=15552000
JWT_REFRESH_EXPIRES_IN=2592000

# Server Configuration
PORT=3000  # Canonical local port for the Node/Express API
NODE_ENV=development
LEGACY_API_BASE_URL=http://localhost:18080  # Bridge to legacy Django during migration

# Email Configuration (for password reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# CORS Configuration (keep in sync with Port Matrix)
CORS_ORIGINS=http://localhost:3001,http://localhost:19000
```

### Mobile (.env)
```env
# API Configuration
API_BASE_URL=http://localhost:3000  # Client adds /ai/v1 prefix automatically
LEGACY_API_BASE_URL=http://localhost:18080/api
API_TIMEOUT=10000

# App Configuration
APP_NAME=Zintli
APP_VERSION=1.0.0
```

### Web (.env)
```env
# API Configuration
REACT_APP_API_BASE_URL=http://localhost:3000  # Client adds /ai/v1 prefix automatically
REACT_APP_APP_NAME=Zintli Admin
REACT_APP_APP_VERSION=1.0.0
```

## Project Structure

```
platform/
├── api/                    # Node.js/Express.js backend
│   ├── src/
│   │   ├── models/        # Database models
│   │   ├── services/      # Business logic
│   │   ├── api/          # API routes and controllers
│   │   └── config/       # Configuration files
│   ├── tests/            # Backend tests
│   └── package.json
├── mobile/               # React Native mobile app
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── screens/      # Screen components
│   │   ├── services/     # API and storage services
│   │   └── navigation/   # Navigation configuration
│   ├── tests/           # Mobile tests
│   └── package.json
├── web/                 # React.js web admin
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Page components
│   │   └── services/    # API services
│   ├── tests/          # Web tests
│   └── package.json
├── shared/             # Shared types and utilities
│   ├── types/          # TypeScript type definitions
│   ├── constants/      # Shared constants
│   └── utils/          # Utility functions
└── docker/             # Docker configuration
    ├── api.Dockerfile
    ├── mobile.Dockerfile
    └── web.Dockerfile
```

## Development Workflow

### 1. Database Development

```bash
# Create a new migration
cd api
npm run db:migrate:create -- --name add_user_preferences

# Run migrations
npm run db:migrate

# Rollback last migration
npm run db:migrate:rollback

# Reset database (WARNING: deletes all data)
npm run db:reset
```

### 2. API Development

```bash
# Start API with hot reload
cd api
npm run dev

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix
```

### 3. Mobile Development

```bash
# Start Metro bundler
cd mobile
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Run tests
npm test

# Build for production
npm run build:ios
npm run build:android
```

### 4. Web Development

```bash
# Start development server
cd web
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Lint code
npm run lint
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests for specific package
cd api && npm test
cd mobile && npm test
cd web && npm test

# Run tests with coverage
npm run test:coverage

# Run integration tests
npm run test:integration

# Run E2E tests
npm run test:e2e
```

### Test Structure

```
tests/
├── unit/              # Unit tests for individual functions
├── integration/       # Integration tests for API endpoints
├── contract/          # Contract tests for API compatibility
└── e2e/              # End-to-end tests for user workflows
```

## API Testing

### Using Postman

1. Import the API collection from `docs/api/postman/`
2. Set up environment variables:
   - `base_url`: http://localhost:3000/ai/v1
   - `access_token`: (get from login response)

### Using curl

```bash
# Register a new user
curl -X POST http://localhost:3000/ai/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "chef@restaurant.com",
    "password": "SecurePass123!",
    "firstName": "John",
    "lastName": "Smith",
    "organizationName": "Test Restaurant"
  }'

# Login
curl -X POST http://localhost:3000/ai/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "chef@restaurant.com",
    "password": "SecurePass123!"
  }'

# Get recipes (with token)
curl -X GET http://localhost:3000/ai/v1/recipes \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Common Issues and Solutions

### Database Connection Issues

```bash
# Check PostgreSQL status
brew services list | grep postgresql
# or
systemctl status postgresql

# Check if database exists
psql -l | grep zintli_dev

# Create database if missing
createdb zintli_dev
```

### Redis Connection Issues

```bash
# Check Redis status
brew services list | grep redis
# or
systemctl status redis

# Test Redis connection
redis-cli ping
```

### Mobile Build Issues

```bash
# Clean and reinstall
cd mobile
rm -rf node_modules
npm install

# Clear Metro cache
npm start -- --reset-cache

# Clean iOS build
cd ios && xcodebuild clean && cd ..

# Clean Android build
cd android && ./gradlew clean && cd ..
```

### Port Conflicts

```bash
# Check what's using port 3000
lsof -i :3000

# Kill process using port
kill -9 $(lsof -t -i:3000)
```

## Production Deployment

### Docker Deployment

```bash
# Build all images
docker-compose build

# Start all services
docker-compose up -d

# Check logs
docker-compose logs -f api
```

### Manual Deployment

```bash
# Build for production
npm run build:all

# Start production servers
npm run start:prod
```

## Getting Help

### Documentation
- API Documentation: `docs/api/`
- Database Schema: `docs/database/`
- Deployment Guide: `docs/deployment/`

### Support
- GitHub Issues: [Create an issue](https://github.com/zintli/platform/issues)
- Email: dev@zintli.app
- Slack: #zintli-dev

### Useful Commands

```bash
# Check all services status
npm run status

# View logs for all services
npm run logs

# Restart all services
npm run restart

# Clean everything and start fresh
npm run clean:all
npm install
npm run setup
```

## Next Steps

1. **Explore the API**: Use Postman or curl to test the endpoints
2. **Create a Recipe**: Use the mobile app to create your first recipe
3. **Set up Locations**: Use the web admin to create multiple locations
4. **Invite Users**: Add team members and assign them to locations
5. **Customize Settings**: Configure organization and location settings

Happy coding! 🚀
