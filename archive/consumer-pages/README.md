# Archived Consumer Pages

## Overview
These Vue.js pages were removed from the active Zintli codebase because they are consumer-focused features that are not relevant for the professional F&B operations that Zintli targets.

## Archived Pages

### Consumer Meal Planning
- **MealPlanPage.vue** - Consumer meal planning interface
- **BooksPage.vue** - Consumer recipe books management
- **BookViewPage.vue** - Consumer recipe book viewing

### Consumer Onboarding & Navigation
- **WelcomePage.vue** - Consumer onboarding flow
- **StartPage.vue** - Consumer home page
- **HelpPage.vue** - Generic help system

### Development & Testing
- **TestPage.vue** - Development testing page
- **404Page.vue** - Generic error page

## Rationale for Removal

### Zintli Focus Areas
Zintli is designed for **professional F&B operations** with:
- Multi-site restaurant management
- Professional recipe costing and nutrition
- Supplier management and expense tracking
- Role-based access controls
- Production planning and MEP workflows

### Consumer Features Not Needed
These archived pages contained consumer-focused features:
- Personal meal planning
- Recipe book collections
- Consumer onboarding flows
- Generic help systems
- Personal recipe management

## Replacement Strategy

### Professional Alternatives
Instead of consumer features, Zintli provides:
- **Production Planning** → MEP Builder for professional kitchens
- **Recipe Management** → Professional recipe costing and versioning
- **Shopping Lists** → Site-scoped procurement management
- **User Onboarding** → Role-based professional setup
- **Help System** → Professional workflow documentation

### Mobile-First Design
Zintli's React Native implementation focuses on:
- Touch-optimized professional interfaces
- Offline capability for kitchen environments
- Voice input for hands-free operation
- Barcode scanning for ingredient lookup
- Role-based dashboards and workflows

## Migration Notes

### If Consumer Features Are Needed
If consumer features are required in the future:
1. These archived pages can be referenced for implementation
2. Consumer features should be implemented as separate modules
3. Professional and consumer features should remain clearly separated
4. Consider creating a separate consumer-focused application

### Code Reuse
Some components from these pages may be reusable:
- Generic form components
- Basic CRUD operations
- Navigation patterns
- Error handling

However, the overall page logic and consumer-focused workflows are not applicable to Zintli's professional use case.

## Archive Date
Archived on: $(date)
Reason: Consumer-focused features not relevant for professional F&B operations
Replacement: Professional React Native mobile application
