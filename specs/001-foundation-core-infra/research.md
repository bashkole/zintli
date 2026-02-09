# Research: Foundation and Core Infrastructure

**Date**: 2025-01-27  
**Feature**: 001-foundation-core-infra  
**Purpose**: Document technology choices and resolve clarifications for foundational infrastructure

## Technology Stack Decisions

## Network & Port Alignment

- **Modern API (`api`)** – `http://localhost:3000/api/v1` (reverse-proxied in staging/production). All new contracts live here and must be documented via OpenAPI.
- **Admin Web (`web`)** – `http://localhost:3001`. Consumes the modern API; ensure `CORS_ORIGINS` includes this port.
- **Legacy Django (`legacy-api`)** – `http://217.154.113.94:18080` (or `http://localhost:18080` when running locally). Only compatibility shims and migration jobs should call it.
- **Redis** – `redis://localhost:6379` for caches and job coordination shared across services.
- **PostgreSQL** – `postgresql://localhost:5432/zintli_dev` as the canonical relational store.
- **Metro Bundler** – `19000/19001` for React Native development; proxy API calls to port `3000`.

Port changes require updates to the constitution, this section, and the environment examples before deployment.

### Backend Architecture

**Decision**: Node.js with Express.js framework  
**Rationale**: 
- JavaScript/TypeScript ecosystem consistency across mobile, web, and backend
- Excellent performance for I/O-intensive operations (API calls, database queries)
- Rich ecosystem for food service domain integrations
- Strong community support and extensive package ecosystem
- Easy deployment and scaling options

**Alternatives considered**:
- Python/Django: Rejected due to mobile/web language inconsistency
- Java/Spring: Rejected due to complexity overhead for small scale requirements
- Go: Rejected due to limited mobile/web ecosystem integration

### Database Stack

**Decision**: PostgreSQL for primary data, Redis for caching and sessions  
**Rationale**:
- PostgreSQL provides ACID compliance for data integrity (constitution requirement)
- Excellent JSON support for flexible recipe data structures
- Strong performance for complex queries across organizations and locations
- Redis provides fast session management and caching for mobile performance
- Both databases have excellent Node.js integration

**Alternatives considered**:
- MongoDB: Rejected due to eventual consistency concerns for financial data
- MySQL: Rejected due to limited JSON support compared to PostgreSQL
- SQLite: Rejected due to multi-user concurrency limitations

### Mobile Framework

**Decision**: React Native  
**Rationale**:
- Cross-platform development (iOS/Android) with single codebase
- Strong offline capabilities with local storage and sync
- Excellent performance for mobile applications
- Large community and ecosystem
- Easy integration with Node.js backend APIs
- Touch-optimized interfaces for kitchen environments

**Alternatives considered**:
- Native iOS/Android: Rejected due to development complexity and time
- Flutter: Rejected due to smaller ecosystem and learning curve
- Ionic: Rejected due to performance limitations for complex UIs

### Web Framework

**Decision**: React.js with TypeScript  
**Rationale**:
- Consistency with mobile app (React Native)
- Excellent admin interface capabilities
- Strong TypeScript support for type safety
- Rich ecosystem for data visualization and management
- Easy integration with backend APIs

**Alternatives considered**:
- Vue.js: Rejected due to team consistency with React
- Angular: Rejected due to complexity overhead for admin interface
- Svelte: Rejected due to smaller ecosystem

### Authentication & Security

**Decision**: JWT tokens with refresh mechanism  
**Rationale**:
- Stateless authentication suitable for mobile-first architecture
- 6-month access token with 30-day refresh token (as specified)
- Easy implementation with Express.js middleware
- Secure token storage in mobile apps
- Cross-platform compatibility

**Alternatives considered**:
- Session-based auth: Rejected due to server-side state management complexity
- OAuth 2.0: Rejected due to complexity for internal authentication
- SAML: Rejected due to enterprise complexity not needed for small scale

### Deployment & Infrastructure

**Decision**: Docker containerization with VPS deployment  
**Rationale**:
- Consistent deployment across environments
- Easy scaling and management
- Cost-effective for small scale requirements
- Kubernetes migration path for future scaling
- Simple CI/CD pipeline integration

**Alternatives considered**:
- Serverless (AWS Lambda): Rejected due to cold start issues for mobile APIs
- Kubernetes: Rejected due to complexity overhead for initial deployment
- Traditional VPS: Rejected due to deployment consistency concerns

## Architecture Patterns

### Microservices Architecture

**Decision**: Modular service structure within monorepo  
**Rationale**:
- Clear separation of concerns (auth, user, organization, recipe services)
- Easy testing and maintenance
- Future scalability for independent service deployment
- Team development efficiency with shared codebase

### Offline-First Strategy

**Decision**: Local storage with intelligent sync  
**Rationale**:
- React Native AsyncStorage for local data persistence
- Background sync when connectivity returns
- Optimistic UI updates for better user experience
- Conflict resolution using optimistic locking

### Multi-Location Data Architecture

**Decision**: Location-based data partitioning with role-based access  
**Rationale**:
- Hierarchical data structure (Organization → Location → Data)
- User role determines location access permissions
- Centralized oversight with location-specific customization
- Efficient data queries with proper indexing

## Performance Optimizations

### Database Optimization
- Proper indexing on organization_id, location_id, user_id
- Connection pooling for PostgreSQL
- Redis caching for frequently accessed data
- Query optimization for complex multi-location queries

### Mobile Performance
- Image optimization and lazy loading
- Efficient list rendering with FlatList
- Background data sync to avoid UI blocking
- Offline-first data access patterns

### API Performance
- Response compression (gzip)
- Request rate limiting
- Database query optimization
- Caching strategies for static data

## Security Considerations

### Data Protection
- End-to-end encryption for sensitive data transmission
- Password hashing with bcrypt
- JWT token security with proper expiration
- Input validation and sanitization

### Compliance
- GDPR compliance with data export/deletion capabilities
- Audit logging for all user actions
- Data retention policies
- Secure data backup and recovery

## Integration Strategy

### API Design
- RESTful API design with OpenAPI documentation
- Consistent error handling and status codes
- Webhook support for real-time updates
- Data export capabilities for accounting systems

### Third-Party Integrations
- Supplier API integrations for cost data
- Accounting system data export
- Email service for notifications
- Push notification service for mobile alerts

## Testing Strategy

### Verification Approach
- **Release Smoke Checklists**: Manual walkthrough of auth, organization management, and recipe CRUD before each deployment.
- **Contract Scripts**: Targeted HTTP scripts validate critical `api/v1` endpoints (`auth`, `organizations`, `recipes`) and legacy proxy health.
- **Monitoring Dashboards**: Log streams and metrics alarms on ports `3000` and `18080` surface regressions quickly.
- **Migration Audits**: When retiring a legacy route, document the change and re-run smoke scripts against both modern and legacy endpoints.

## Monitoring & Observability

### Logging
- Structured logging with Winston
- Request/response logging for API calls
- Error tracking and alerting
- Performance metrics collection

### Health Checks
- Database connectivity monitoring
- Redis cache health checks
- API endpoint availability
- Mobile app crash reporting

## Conclusion

All technology choices align with the constitution requirements for mobile-first architecture, food service domain expertise, data integrity, offline-first operations, multi-location governance, test-first development, and integration-ready architecture. The selected stack provides a solid foundation for the food service platform while maintaining simplicity and cost-effectiveness for the initial scale requirements.
