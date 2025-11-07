<!--
Sync Impact Report:
Version change: 0.0.0 → 1.0.0
Modified principles: N/A (initial creation)
Added sections: Mobile-First Architecture, Food Service Domain Expertise, Data Integrity & Compliance, Offline-First Operations, Multi-Location Governance
Removed sections: N/A
Templates requiring updates: ✅ plan-template.md, ✅ spec-template.md, ✅ tasks-template.md
Follow-up TODOs: None
-->

# Zintli Constitution

## Core Principles

### I. Mobile-First Architecture (NON-NEGOTIABLE)
Every feature MUST be designed for mobile-first experience with touch-optimized interfaces suitable for kitchen environments. Native mobile applications (iOS/Android) are the primary interface, with web access providing administrative capabilities. All user interactions must be optimized for mobile devices with offline capabilities for core functionality.

**Rationale**: Food service professionals work in kitchen environments where mobile devices are the primary tool, and connectivity may be unreliable. The constitution ensures the platform serves its core users effectively.

### II. Food Service Domain Expertise
All features MUST be designed specifically for food service operations, not adapted from generic business software. Every component must understand the unique challenges of recipe management, supplier relationships, nutritional compliance, and multi-location operations.

**Rationale**: The platform's value proposition depends on deep understanding of food service workflows, supplier dynamics, and operational requirements that generic business software cannot address.

### III. Data Integrity & Compliance (NON-NEGOTIABLE)
All data operations MUST maintain 95%+ accuracy in cost tracking and 98%+ accuracy in nutritional analysis compared to manual processes. Every data point must be traceable, auditable, and compliant with GDPR, nutritional standards, and supplier certification requirements.

**Rationale**: Food service operations require precise cost control and nutritional compliance. Data accuracy is critical for business decisions, regulatory compliance, and customer trust.

### IV. Offline-First Operations
Core functionality MUST be available offline with intelligent synchronization when connectivity returns. Recipe viewing, basic data entry, and supplier information access must work without internet connection.

**Rationale**: Kitchen environments often have unreliable connectivity. Offline capabilities ensure continuous operations and user productivity regardless of network conditions.

### V. Multi-Location Governance
All features MUST support role-based access control across multiple locations with centralized oversight and location-specific customization. Users must be able to switch between locations and access appropriate data based on their permissions.

**Rationale**: Target customers operate across multiple sites and countries. The platform must enable both centralized control and location-specific operations while maintaining data security and operational efficiency.

### VI. Test-First Development (NON-NEGOTIABLE)
TDD mandatory: Tests written → User approved → Tests fail → Then implement. Red-Green-Refactor cycle strictly enforced. All critical business logic, user workflows, and data operations must have comprehensive test coverage.

**Rationale**: Food service operations cannot tolerate system failures that could impact cost tracking, supplier relationships, or regulatory compliance. Test-first development ensures reliability and maintainability.

### VII. Integration-Ready Architecture
All components MUST expose functionality via RESTful APIs and support third-party integrations. The system must provide webhook support for real-time updates and data export capabilities for existing accounting systems.

**Rationale**: Food service operations use multiple systems (accounting, ERP, supplier portals). The platform must integrate seamlessly with existing workflows and provide data export capabilities.

## Technical Standards

### Architecture Requirements
- **Microservices Architecture**: Separate services for recipe management, supplier management, user management, and analytics
- **Database Stack**: PostgreSQL for primary data storage, Redis for caching and session management
- **Technology Stack**: React Native (mobile), React.js (web), Node.js/Express.js (backend)
- **Deployment**: Docker containerized deployment on VPS with Kubernetes migration path

### Performance Standards
- **Response Times**: Sub-3-second page load times, 99% uptime
- **Scalability**: Support 1000+ concurrent users without performance degradation
- **Mobile Performance**: Optimized for sub-3-second response times on mobile devices
- **Offline Capability**: Core functionality available without internet connection

### Security & Compliance
- **Data Protection**: End-to-end encryption for all data transmission and storage
- **Compliance**: GDPR compliance, audit logging for all user actions and system changes
- **Authentication**: OAuth 2.0 for authentication with role-based access control
- **Data Backup**: Disaster recovery capabilities with data backup and recovery procedures

## Development Workflow

### Code Review Requirements
- All PRs must verify compliance with constitution principles
- Mobile-first design must be validated for each feature
- Data integrity requirements must be tested and verified
- Offline functionality must be demonstrated for core features
- Multi-location access controls must be validated

### Quality Gates
- **Constitution Check**: Must pass before any feature development begins
- **Mobile Testing**: All features must be tested on mobile devices
- **Offline Testing**: Core functionality must be validated offline
- **Data Accuracy**: Cost tracking and nutritional analysis accuracy must be verified
- **Integration Testing**: API endpoints and third-party integrations must be tested

### Deployment Standards
- **Environment Management**: Development, staging, and production environments with proper configuration
- **Monitoring**: Comprehensive logging and monitoring for all system components
- **Rollback Capability**: Ability to quickly rollback deployments if issues arise
- **Performance Monitoring**: Continuous monitoring of response times and system performance

## Governance

**Constitution Supersedes All Other Practices**: This constitution takes precedence over all other development practices, coding standards, and project documentation. Any conflicts must be resolved in favor of constitution principles.

**Amendment Procedure**: Constitution amendments require:
1. Documentation of the proposed change and rationale
2. Approval from project stakeholders
3. Migration plan for any breaking changes
4. Update to all dependent templates and documentation
5. Version increment according to semantic versioning rules

**Compliance Review**: All development work must be reviewed for constitution compliance. Violations must be justified with clear rationale and simpler alternatives must be considered and rejected with documented reasoning.

**Version**: 1.0.0 | **Ratified**: 2025-01-27 | **Last Amended**: 2025-01-27