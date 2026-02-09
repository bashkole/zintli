# Implementation Plan: Foundation and Core Infrastructure

**Branch**: `001-foundation-core-infra` | **Date**: 2025-01-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-foundation-core-infra/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Establish the foundational infrastructure for a mobile-first food service platform with monorepo structure, CI/CD pipeline, user authentication with JWT tokens, multi-location organization management, and basic recipe storage. The platform uses React Native for mobile, React.js for web, Node.js/Express.js for the primary API, and preserves a legacy Django surface for supermarket flows until parity is reached. PostgreSQL and Redis remain shared services with clear port governance.

## Technical Context

**Language/Version**: Node.js 18+, React Native 0.72+, React 18+, TypeScript 5+  
**Primary Dependencies**: Express.js, React Native, React.js, PostgreSQL, Redis, JWT, bcrypt  
**Storage**: PostgreSQL for primary data, Redis for caching and session management  
**Testing**: Manual validation playbooks, smoke scripts, observability dashboards (automated tests intentionally minimized per platform policy)  
**Target Platform**: Mobile-first (iOS/Android), Web admin interface, Linux server deployment  
**Project Type**: Mobile + API (React Native mobile app + Node.js backend + React web admin)  
**Performance Goals**: Sub-3-second page load times, 99% uptime, <100 concurrent users without degradation  
**Constraints**: Offline-first operations, mobile-optimized, GDPR compliant, <200ms API response times  
**Scale/Scope**: <1,000 recipes per organization, <100 concurrent users, multi-location support

### Network Dependencies

| Service | Endpoint | Purpose |
| --- | --- | --- |
| Modern API (`api`) | `http://localhost:3000/api/v1` | Primary contract surface for mobile/web clients and third-party integrations. |
| Admin Web (`web`) | `http://localhost:3001` | React/Next admin shell; requires CORS pairing with port `3000`. |
| Legacy Django (`legacy-api`) | `http://localhost:8000` (local), `http://217.154.113.94:18080` (remote) | Transitional supermarket and auth flows consumed via compatibility routes in `api/src/index.ts`. |
| Redis | `redis://localhost:6379` | Caching and background job coordination. |
| PostgreSQL | `postgresql://localhost:5432/zintli_dev` | Primary relational datastore. |

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### ✅ Mobile-First Architecture (NON-NEGOTIABLE)
- **Status**: COMPLIANT
- **Evidence**: React Native selected for mobile-first experience, touch-optimized interfaces
- **Implementation**: Native mobile applications as primary interface, web for admin

### ✅ Food Service Domain Expertise
- **Status**: COMPLIANT  
- **Evidence**: Platform designed specifically for food service operations with recipe management focus
- **Implementation**: Deep understanding of recipe management, supplier relationships, multi-location operations

### ✅ Data Integrity & Compliance (NON-NEGOTIABLE)
- **Status**: COMPLIANT
- **Evidence**: PostgreSQL for data integrity, audit logging for all user actions
- **Implementation**: Traceable, auditable data with GDPR compliance

### ✅ Offline-First Operations
- **Status**: COMPLIANT
- **Evidence**: React Native with offline capabilities, Redis for local caching
- **Implementation**: Core functionality available offline with intelligent sync

### ✅ Multi-Location Governance
- **Status**: COMPLIANT
- **Evidence**: Role-based access control across locations, location switching functionality
- **Implementation**: Centralized oversight with location-specific customization

### ✅ Quality & Verification
- **Status**: COMPLIANT
- **Evidence**: Manual smoke playbooks, contract scripts, and observability dashboards executed per release checklist
- **Implementation**: Focus on operational monitoring with targeted verification in lieu of broad automated suites

### ✅ Integration-Ready Architecture
- **Status**: COMPLIANT
- **Evidence**: RESTful APIs, webhook support, data export capabilities
- **Implementation**: Microservices architecture with API exposure

## Project Structure

### Documentation (this feature)

```
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```
api/
├── src/
│   ├── models/
│   │   ├── User.ts
│   │   ├── Organization.ts
│   │   ├── Location.ts
│   │   └── Recipe.ts
│   ├── services/
│   │   ├── auth/
│   │   ├── user/
│   │   ├── organization/
│   │   └── recipe/
│   ├── api/
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── controllers/
│   ├── config/
│   └── utils/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── contract/
└── package.json

mobile/
├── src/
│   ├── components/
│   │   ├── auth/
│   │   ├── recipe/
│   │   └── common/
│   ├── screens/
│   │   ├── auth/
│   │   ├── recipe/
│   │   └── organization/
│   ├── services/
│   │   ├── api/
│   │   └── storage/
│   ├── navigation/
│   └── utils/
├── tests/
│   ├── unit/
│   └── integration/
└── package.json

web/
├── src/
│   ├── components/
│   │   ├── auth/
│   │   ├── admin/
│   │   └── common/
│   ├── pages/
│   │   ├── auth/
│   │   ├── admin/
│   │   └── dashboard/
│   ├── services/
│   └── utils/
├── tests/
│   ├── unit/
│   └── integration/
└── package.json

shared/
├── types/
├── constants/
└── utils/

docker/
├── api.Dockerfile
├── mobile.Dockerfile
└── web.Dockerfile

docs/
├── api/
└── deployment/

package.json
```

**Structure Decision**: Mobile + API architecture selected based on constitution requirements for mobile-first experience. The structure separates concerns with:
- `api/`: Node.js/Express.js backend with PostgreSQL and Redis
- `mobile/`: React Native application for iOS/Android
- `web/`: React.js admin interface for desktop management
- `shared/`: Common types and utilities across platforms
- `docker/`: Containerization for deployment
- `docs/`: API documentation and deployment guides

## Complexity Tracking

*Fill ONLY if Constitution Check has violations that must be justified*

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |

