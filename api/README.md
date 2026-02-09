# Zintli Platform API

Backend API for the Zintli mobile-first food service platform.

## Features

- **Authentication**: JWT-based authentication with refresh tokens
- **User Management**: Role-based access control and multi-location support
- **Recipe Management**: Create, store, and manage recipes with ingredients
- **Organization Management**: Multi-location organization support
- **Database**: PostgreSQL with Prisma ORM
- **Caching**: Redis for session management and caching
- **API Documentation**: Swagger/OpenAPI documentation
- **Testing**: Comprehensive test suite with Jest
- **Security**: Password hashing, rate limiting, CORS protection

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis
- **Authentication**: JWT with bcrypt password hashing
- **Validation**: Joi schema validation
- **Logging**: Winston logger
- **Testing**: Jest with Supertest
- **Documentation**: Swagger/OpenAPI

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- npm 9+

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy environment file:
   ```bash
   cp .env.example .env
   ```

4. Update environment variables in `.env`

5. Set up the database:
   ```bash
   # Make sure Docker containers are running
   docker-compose up -d postgres redis
   
   # Run Prisma migrations
   npm run db:migrate
   
   # Generate Prisma Client
   npm run db:generate
   
   # (Optional) Seed the database
   npm run db:seed
   ```
   
   **Note**: See [Database Architecture Documentation](../docs/DATABASE-ARCHITECTURE.md) for detailed setup instructions.

6. Start the development server:
   ```bash
   npm run dev
   ```

### Docker Setup

1. Start services with Docker Compose:
   ```bash
   docker-compose up -d
   ```

2. Run database migrations:
   ```bash
   # Wait for database to be ready
   docker-compose exec postgres pg_isready -U zintli
   
   # Run migrations inside the API container
   docker-compose exec api npm run db:migrate
   
   # Generate Prisma Client
   docker-compose exec api npm run db:generate
   ```
   
   **Troubleshooting**: If you get "table does not exist" errors, run migrations:
   ```bash
   docker-compose exec api npm run db:migrate
   ```

## API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:3000/api-docs
- **Health Check**: http://localhost:3000/health

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build the application
- `npm run start` - Start production server
- `npm run test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run db:migrate` - Run database migrations
- `npm run db:generate` - Generate Prisma client
- `npm run db:seed` - Seed the database
- `npm run db:studio` - Open Prisma Studio

## Project Structure

```
api/
├── src/
│   ├── api/
│   │   ├── controllers/     # Request handlers
│   │   ├── middleware/      # Express middleware
│   │   └── routes/          # API routes
│   ├── config/              # Configuration files
│   ├── models/              # Data models (if needed)
│   ├── services/            # Business logic
│   └── utils/               # Utility functions
├── prisma/
│   └── schema.prisma        # Database schema
├── tests/
│   ├── unit/                # Unit tests
│   ├── integration/         # Integration tests
│   └── contract/            # Contract tests
└── package.json
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment | `development` |
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `JWT_SECRET` | JWT signing secret | Required |
| `JWT_ACCESS_EXPIRY` | Access token expiry | `15m` |
| `JWT_REFRESH_EXPIRY` | Refresh token expiry | `6M` |
| `CORS_ORIGINS` | Allowed CORS origins | `http://localhost:3000,http://localhost:3001` |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user

### Users (Placeholder)
- `GET /api/users` - Get users (to be implemented)

### Organizations (Placeholder)
- `GET /api/organizations` - Get organizations (to be implemented)

### Locations (Placeholder)
- `GET /api/locations` - Get locations (to be implemented)

### Recipes (Placeholder)
- `GET /api/recipes` - Get recipes (to be implemented)

## Testing

Run the test suite:
```bash
npm test
```

Run tests with coverage:
```bash
npm run test:coverage
```

## Contributing

1. Follow the existing code style
2. Write tests for new features
3. Update documentation as needed
4. Ensure all tests pass before submitting

## License

Proprietary - Zintli Development Team
