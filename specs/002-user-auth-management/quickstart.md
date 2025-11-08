# Quickstart Guide: Authentication and User Management

**Feature**: Authentication and User Management  
**Date**: 2025-01-27  
**Phase**: 1 - Design & Contracts

## Overview

This quickstart guide provides step-by-step instructions for implementing the authentication and user management system for food service operations. The system supports mobile-first architecture with offline capabilities, role-based access control, and multi-location organizational hierarchy.

## Prerequisites

- Node.js 18+ and npm/yarn
- PostgreSQL 13+ database
- Redis 6+ for session management
- React Native development environment (for mobile app)
- Git for version control

## Quick Setup

### 1. Database Setup

```sql
-- Create database
CREATE DATABASE zintli_auth;

-- Create user
CREATE USER zintli_user WITH PASSWORD 'secure_password';

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE zintli_auth TO zintli_user;
```

### 2. Environment Configuration

Create `.env` file in the project root:

```env
# Database
DATABASE_URL=postgresql://zintli:password@localhost:5432/zintli_dev
REDIS_URL=redis://localhost:6379

# Server
PORT=3000
NODE_ENV=development
LEGACY_API_BASE_URL=http://localhost:18080

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here
JWT_EXPIRES_IN=180d
JWT_REFRESH_EXPIRES_IN=180d

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# CORS Configuration
CORS_ORIGINS=http://localhost:3001,http://localhost:19000

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 3. Backend API Setup

```bash
# Initialize project
mkdir zintli-auth-api
cd zintli-auth-api
npm init -y

# Install dependencies
npm install express cors helmet morgan compression
npm install jsonwebtoken bcryptjs express-rate-limit
npm install sequelize pg pg-hstore
npm install redis ioredis
npm install nodemailer
npm install joi express-validator
npm install dotenv

# Install dev dependencies
npm install -D @types/node @types/express @types/jsonwebtoken
npm install -D @types/bcryptjs @types/cors @types/morgan
npm install -D typescript ts-node nodemon
npm install -D jest supertest @types/jest @types/supertest
```

### 4. Mobile App Setup

```bash
# Initialize React Native project
npx react-native init ZintliAuth --template react-native-template-typescript
cd ZintliAuth

# Install authentication dependencies
npm install @react-native-async-storage/async-storage
npm install react-native-keychain
npm install axios
npm install @react-navigation/native @react-navigation/stack
npm install react-native-screens react-native-safe-area-context

# Install dev dependencies
npm install -D @types/react-native-vector-icons
```

## Core Implementation

### 1. Database Models

Create the database models using Sequelize:

```typescript
// models/User.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class User extends Model {
  public id!: string;
  public email!: string;
  public passwordHash!: string;
  public firstName!: string;
  public lastName!: string;
  public phone?: string;
  public isActive!: boolean;
  public emailVerified!: boolean;
  public lastLoginAt?: Date;
  public organizationId!: string;
  public roleId!: string;
  public profileData?: any;
}

User.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  passwordHash: {
    type: DataTypes.STRING,
    allowNull: false
  },
  firstName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  lastName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  emailVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  lastLoginAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  organizationId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Organizations',
      key: 'id'
    }
  },
  roleId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Roles',
      key: 'id'
    }
  },
  profileData: {
    type: DataTypes.JSONB,
    allowNull: true
  }
}, {
  sequelize,
  modelName: 'User',
  tableName: 'users'
});
```

### 2. Authentication Service

```typescript
// services/authService.ts
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

export class AuthService {
  private static readonly SALT_ROUNDS = 12;
  private static readonly JWT_SECRET = process.env.JWT_SECRET!;
  private static readonly JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

  static async register(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    organizationId: string;
    roleId: string;
  }) {
    // Hash password
    const passwordHash = await bcrypt.hash(userData.password, this.SALT_ROUNDS);
    
    // Create user
    const user = await User.create({
      ...userData,
      passwordHash
    });

    // Generate tokens
    const tokens = this.generateTokens(user.id);
    
    return { user, ...tokens };
  }

  static async login(email: string, password: string) {
    // Find user
    const user = await User.findOne({ where: { email } });
    if (!user || !user.isActive) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    // Update last login
    await user.update({ lastLoginAt: new Date() });

    // Generate tokens
    const tokens = this.generateTokens(user.id);
    
    return { user, ...tokens };
  }

  private static generateTokens(userId: string) {
    const accessToken = jwt.sign(
      { userId, type: 'access' },
      this.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const refreshToken = jwt.sign(
      { userId, type: 'refresh' },
      this.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
  }
}
```

### 3. API Routes

```typescript
// routes/auth.ts
import express from 'express';
import { AuthService } from '../services/authService';
import { validateRegister, validateLogin } from '../middleware/validation';

const router = express.Router();

// Register endpoint
router.post('/register', validateRegister, async (req, res) => {
  try {
    const result = await AuthService.register(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Login endpoint
router.post('/login', validateLogin, async (req, res) => {
  try {
    const result = await AuthService.login(req.body.email, req.body.password);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

export default router;
```

### 4. Mobile Authentication Hook

```typescript
// hooks/useAuth.ts
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthService } from '../services/authService';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false
  });

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (token) {
        // Verify token and get user data
        const user = await AuthService.verifyToken(token);
        setAuthState({
          user,
          isLoading: false,
          isAuthenticated: true
        });
      } else {
        setAuthState({
          user: null,
          isLoading: false,
          isAuthenticated: false
        });
      }
    } catch (error) {
      setAuthState({
        user: null,
        isLoading: false,
        isAuthenticated: false
      });
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const result = await AuthService.login(email, password);
      await AsyncStorage.setItem('accessToken', result.accessToken);
      await AsyncStorage.setItem('refreshToken', result.refreshToken);
      
      setAuthState({
        user: result.user,
        isLoading: false,
        isAuthenticated: true
      });
      
      return result;
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
    setAuthState({
      user: null,
      isLoading: false,
      isAuthenticated: false
    });
  };

  return {
    ...authState,
    login,
    logout
  };
};
```

## Testing

### 1. Unit Tests

```typescript
// tests/services/authService.test.ts
import { AuthService } from '../../services/authService';
import { User } from '../../models/User';

describe('AuthService', () => {
  describe('register', () => {
    it('should create a new user with hashed password', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
        organizationId: 'org-123',
        roleId: 'role-123'
      };

      const result = await AuthService.register(userData);
      
      expect(result.user.email).toBe(userData.email);
      expect(result.user.passwordHash).not.toBe(userData.password);
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });
  });

  describe('login', () => {
    it('should authenticate user with valid credentials', async () => {
      // Setup test user
      const user = await User.create({
        email: 'test@example.com',
        passwordHash: await bcrypt.hash('password123', 12),
        firstName: 'John',
        lastName: 'Doe',
        organizationId: 'org-123',
        roleId: 'role-123'
      });

      const result = await AuthService.login('test@example.com', 'password123');
      
      expect(result.user.id).toBe(user.id);
      expect(result.accessToken).toBeDefined();
    });
  });
});
```

### 2. Integration Tests

```typescript
// tests/integration/auth.test.ts
import request from 'supertest';
import app from '../../app';

describe('Authentication API', () => {
  describe('POST /auth/register', () => {
    it('should register a new user', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Smith',
        organizationId: 'org-123',
        roleId: 'role-123'
      };

      const response = await request(app)
        .post('/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.user.email).toBe(userData.email);
      expect(response.body.accessToken).toBeDefined();
    });
  });
});
```

## Deployment

### 1. Docker Configuration

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
```

### 2. Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://zintli_user:password@db:5432/zintli_auth
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis

  db:
    image: postgres:13
    environment:
      - POSTGRES_DB=zintli_auth
      - POSTGRES_USER=zintli_user
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:6-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

## Security Checklist

- [ ] Passwords are hashed with bcrypt (12+ rounds)
- [ ] JWT tokens have appropriate expiration times
- [ ] Rate limiting is implemented on auth endpoints
- [ ] Input validation is applied to all endpoints
- [ ] HTTPS is enforced in production
- [ ] CORS is properly configured
- [ ] Database connections use SSL
- [ ] Sensitive data is encrypted at rest
- [ ] Audit logging is implemented
- [ ] Session management is secure

## Next Steps

1. Implement role-based access control middleware
2. Add multi-location support
3. Implement password reset functionality
4. Add comprehensive error handling
5. Set up monitoring and logging
6. Implement offline capabilities for mobile app
7. Add comprehensive test coverage
8. Set up CI/CD pipeline
