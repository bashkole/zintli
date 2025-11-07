# Zintli UI/UX Specification

## Introduction

This document defines the user experience goals, information architecture, user flows, and visual design specifications for Zintli's user interface. It serves as the foundation for visual design and frontend development, ensuring a cohesive and user-centered experience.

### Overall UX Goals & Principles

#### Target User Personas

**Primary User: Multi-Location Restaurant Operations Manager**
- Technical professionals managing 5+ restaurant locations
- Need advanced features for supplier management and cost optimization
- Require mobile access for kitchen environments and supplier visits
- Value efficiency and comprehensive reporting capabilities

**Secondary User: Independent Restaurant Group Owner**
- Managing 2-10 locations with limited resources
- Need professional-grade tools without enterprise complexity
- Require mobile-first solutions for operational flexibility
- Value simplicity and cost-effective solutions

#### Usability Goals

- **Ease of Learning**: New users can complete core tasks (recipe creation, supplier management) within 10 minutes
- **Efficiency of Use**: Power users can access critical information and complete procurement tasks with minimal taps
- **Error Prevention**: Clear validation and confirmation for cost changes and supplier modifications
- **Offline Reliability**: Core functionality available without internet connection for kitchen environments
- **Memorability**: Infrequent users can return and navigate the system without relearning

#### Design Principles

1. **Mobile-First Kitchen Optimization** - Design primarily for mobile devices in kitchen environments with touch-friendly interfaces
2. **Offline-First Reliability** - Core functionality must work without internet connection with smart synchronization
3. **Data-Driven Clarity** - Present cost analysis, supplier performance, and nutritional information with clear visualizations
4. **Role-Based Simplicity** - Interface adapts to user roles and permissions to show only relevant information
5. **Accessible by Default** - Design for all users including those working in challenging kitchen environments

### Change Log

| Date | Version | Description | Author |
|------|---------|-------------|---------|
| [Current Date] | 1.0 | Initial UI/UX specification creation | Sally (UX Expert) |

## Information Architecture (IA)

### Site Map / Screen Inventory

```mermaid
graph TD
    A[Login/Authentication] --> B[Main Dashboard]
    B --> C[Recipe Management]
    B --> D[Supplier Management]
    B --> E[Cost Analysis]
    B --> F[Order Management]
    B --> G[Settings]
    
    C --> C1[Recipe List]
    C --> C2[Recipe Detail]
    C --> C3[Recipe Creation]
    C --> C4[Recipe Edit]
    C --> C5[Nutritional Analysis]
    
    D --> D1[Supplier List]
    D --> D2[Supplier Detail]
    D --> D3[Supplier Products]
    D --> D4[Supplier Notes]
    
    E --> E1[Cost Dashboard]
    E --> E2[Recipe Costing]
    E --> E3[Price Trends]
    E --> E4[Sales Upload]
    E --> E5[Stock Reconciliation]
    
    F --> F1[Order List]
    F --> F2[Order Creation]
    F --> F3[Order Detail]
    F --> F4[Delivery Management]
    F --> F5[Invoice Management]
    
    G --> G1[User Management]
    G --> G2[Location Management]
    G --> G3[Organization Settings]
    G --> G4[App Settings]
    
    B --> H[Multi-Location Selector]
    B --> I[Reports]
    I --> I1[Cost Reports]
    I --> I2[Supplier Reports]
    I --> I3[Nutritional Reports]
```

### Navigation Structure

**Primary Navigation:** Bottom tab navigation for mobile with 5 main sections:
- Dashboard (home icon)
- Recipes (chef hat icon)
- Suppliers (truck icon)
- Orders (shopping cart icon)
- Settings (gear icon)

**Secondary Navigation:** Contextual navigation within each section:
- Breadcrumb navigation for deep navigation
- Floating action buttons for primary actions (Create Recipe, New Order)
- Swipe gestures for quick actions and navigation

**Breadcrumb Strategy:** Location-based breadcrumbs showing: Current Location > Section > Subsection > Detail View

## User Flows

### Recipe Creation and Management Flow

**User Goal:** Create and manage recipes with nutritional analysis and cost tracking

**Entry Points:** Main Dashboard → Recipes → Create Recipe button

**Success Criteria:** Recipe created with complete nutritional information, cost analysis, and sharing permissions set

#### Flow Diagram

```mermaid
graph TD
    A[Start: Recipe Creation] --> B[Enter Recipe Name & Description]
    B --> C[Add Ingredients]
    C --> D[Set Quantities]
    D --> E[Calculate Nutritional Info]
    E --> F[Review Cost Analysis]
    F --> G[Set Sharing Permissions]
    G --> H[Save Recipe]
    H --> I[Recipe Created Successfully]
    
    C --> C1[Search Ingredient Database]
    C --> C2[Add Custom Ingredient]
    C1 --> D
    C2 --> D
    
    E --> E1[Manual Nutritional Entry]
    E --> E2[Database Nutritional Lookup]
    E1 --> F
    E2 --> F
    
    F --> F1[Review Cost Breakdown]
    F --> F2[Set Cost Alerts]
    F1 --> G
    F2 --> G
```

#### Edge Cases & Error Handling:
- Ingredient not found in database - provide option to add custom ingredient
- Nutritional information missing - prompt for manual entry or skip
- Cost calculation fails - show warning and allow manual cost entry
- Network connectivity issues - save locally and sync when online
- Recipe name conflicts - suggest alternative names or allow override

#### Notes:
Flow supports both online and offline recipe creation with automatic synchronization when connectivity is restored.

### Supplier Order Management Flow

**User Goal:** Create and track orders with suppliers for procurement

**Entry Points:** Main Dashboard → Orders → New Order button

**Success Criteria:** Order created and sent to supplier with tracking information

#### Flow Diagram

```mermaid
graph TD
    A[Start: New Order] --> B[Select Supplier]
    B --> C[Choose Products/Ingredients]
    C --> D[Set Quantities]
    D --> E[Review Order Summary]
    E --> F[Add Order Notes]
    F --> G[Set Delivery Date]
    G --> H[Submit Order]
    H --> I[Order Confirmation]
    I --> J[Track Order Status]
    
    B --> B1[Search Supplier List]
    B --> B2[View Supplier Details]
    B1 --> C
    B2 --> C
    
    C --> C1[Browse Product Catalog]
    C --> C2[Search Specific Products]
    C1 --> D
    C2 --> D
    
    E --> E1[Review Total Cost]
    E --> E2[Check Availability]
    E1 --> F
    E2 --> F
```

#### Edge Cases & Error Handling:
- Supplier not responding - show alternative suppliers for same products
- Product out of stock - suggest alternatives or backorder options
- Order submission fails - save as draft and retry later
- Delivery date conflicts - suggest alternative dates
- Network connectivity issues - save locally and submit when online

#### Notes:
Flow includes offline capability for order creation with automatic submission when connectivity is restored.

### Cost Analysis and Reporting Flow

**User Goal:** Analyze recipe costs and generate profitability reports

**Entry Points:** Main Dashboard → Cost Analysis → Recipe Costing

**Success Criteria:** Cost analysis completed with actionable insights for menu optimization

#### Flow Diagram

```mermaid
graph TD
    A[Start: Cost Analysis] --> B[Select Recipe/Time Period]
    B --> C[View Cost Breakdown]
    C --> D[Analyze Price Trends]
    D --> E[Upload Sales Data]
    E --> F[Generate Profitability Report]
    F --> G[Review Insights]
    G --> H[Export Report]
    
    C --> C1[Ingredient Cost Analysis]
    C --> C2[Labor Cost Calculation]
    C1 --> D
    C2 --> D
    
    E --> E1[CSV Upload Template]
    E --> E2[Manual Sales Entry]
    E1 --> F
    E2 --> F
    
    F --> F1[Profit Margin Analysis]
    F --> F2[Menu Engineering Report]
    F1 --> G
    F2 --> G
```

#### Edge Cases & Error Handling:
- Cost data missing - prompt for manual entry or supplier price update
- Sales data upload fails - provide error details and retry option
- Report generation fails - show progress and allow retry
- Data inconsistency - highlight discrepancies and suggest corrections
- Export format issues - provide alternative export options

#### Notes:
Flow supports both real-time cost analysis and historical trend analysis with comprehensive reporting capabilities.

## Wireframes & Mockups

### Design Files

**Primary Design Files:** Figma workspace for Zintli mobile and web interface design
- Mobile app wireframes and high-fidelity prototypes
- Web responsive design specifications
- Component library and design system documentation
- User flow prototypes and interaction specifications

### Key Screen Layouts

#### Main Dashboard Screen

**Purpose:** Central hub providing overview of key metrics, recent activities, and quick actions for food service operations

**Key Elements:**
- Location selector header with current location display
- Key metrics cards (total recipes, active suppliers, pending orders, cost trends)
- Recent activity feed (latest recipes, orders, supplier updates)
- Quick action buttons (Create Recipe, New Order, Cost Analysis)
- Bottom navigation tabs (Dashboard, Recipes, Suppliers, Orders, Settings)

**Interaction Notes:** Touch-optimized cards with swipe gestures for quick actions, pull-to-refresh for data updates, and contextual notifications for important updates

**Design File Reference:** [Figma: Dashboard Mobile Layout - Frame 1.1]

#### Recipe Management Screen

**Purpose:** Comprehensive recipe management with nutritional analysis and cost tracking capabilities

**Key Elements:**
- Recipe list with search and filter options
- Recipe cards showing name, cost, nutritional summary, and sharing status
- Floating action button for recipe creation
- Swipe gestures for quick actions (edit, share, delete)
- Nutritional and cost indicators on recipe cards

**Interaction Notes:** Infinite scroll for recipe list, tap-to-expand for recipe details, swipe gestures for quick actions, and offline indicator for unsynced changes

**Design File Reference:** [Figma: Recipe Management Mobile Layout - Frame 2.1]

#### Supplier Management Screen

**Purpose:** Simplified supplier management focused on organization needs with contact information and product catalogs

**Key Elements:**
- Supplier list with status indicators (active, inactive, pending)
- Supplier cards showing company name, contact person, and product count
- Search and filter functionality for supplier discovery
- Quick contact options (call, email, notes)
- Supplier performance indicators and delivery status

**Interaction Notes:** Tap-to-view supplier details, swipe gestures for quick contact actions, and offline access to supplier information

**Design File Reference:** [Figma: Supplier Management Mobile Layout - Frame 3.1]

#### Cost Analysis Dashboard

**Purpose:** Real-time cost analysis and profitability reporting with data visualization

**Key Elements:**
- Cost trend charts and graphs
- Recipe profitability indicators
- Price comparison tables
- CSV upload functionality for sales data
- Export and reporting options

**Interaction Notes:** Interactive charts with tap-to-drill-down functionality, drag-and-drop CSV upload, and gesture-based chart navigation

**Design File Reference:** [Figma: Cost Analysis Mobile Layout - Frame 4.1]

#### Order Management Screen

**Purpose:** Order creation, tracking, and management with supplier integration

**Key Elements:**
- Order list with status indicators (pending, confirmed, delivered)
- Order creation form with supplier selection
- Product catalog integration
- Delivery tracking and status updates
- Order notes and communication history

**Interaction Notes:** Step-by-step order creation wizard, real-time status updates, and offline order creation with sync when online

**Design File Reference:** [Figma: Order Management Mobile Layout - Frame 5.1]

#### Settings and User Management Screen

**Purpose:** User management, location management, and organization settings

**Key Elements:**
- User role management and permissions
- Location settings and switching
- Organization configuration
- App preferences and notifications
- Data export and backup options

**Interaction Notes:** Tabbed interface for different setting categories, location switching with confirmation, and role-based access control

**Design File Reference:** [Figma: Settings Mobile Layout - Frame 6.1]

## Component Library / Design System

### Design System Approach

**Design System Approach:** Create a custom design system optimized for food service operations with mobile-first components, maintaining the existing color base interface while enhancing usability and functionality. The system will include reusable components, consistent spacing, and accessibility compliance.

### Core Components

#### Button Component

**Purpose:** Primary interaction element for user actions throughout the application

**Variants:** 
- Primary (main actions like Create Recipe, Submit Order)
- Secondary (secondary actions like Cancel, Save Draft)
- Text (subtle actions like Edit, Delete)
- Floating Action (quick access to primary functions)

**States:** Default, Hover, Active, Disabled, Loading

**Usage Guidelines:** Use primary buttons for main actions, secondary for supporting actions, text buttons for subtle interactions, and floating action buttons for quick access to primary functions

#### Card Component

**Purpose:** Container for grouping related information and actions

**Variants:**
- Recipe Card (recipe information with nutritional and cost data)
- Supplier Card (supplier information with contact details)
- Order Card (order information with status and tracking)
- Metric Card (dashboard metrics and KPIs)

**States:** Default, Hover, Selected, Loading

**Usage Guidelines:** Use cards to group related information, maintain consistent spacing and visual hierarchy, and ensure touch-friendly tap targets

#### Form Input Component

**Purpose:** Data entry and user input elements

**Variants:**
- Text Input (recipe names, descriptions, quantities)
- Number Input (quantities, prices, nutritional values)
- Select Dropdown (supplier selection, location switching)
- Date Picker (delivery dates, order dates)
- File Upload (CSV upload for sales data and stock reconciliation)

**States:** Default, Focus, Filled, Error, Disabled

**Usage Guidelines:** Provide clear labels and validation feedback, use appropriate input types for data entry, and ensure keyboard accessibility

#### Navigation Component

**Purpose:** Primary navigation and wayfinding elements

**Variants:**
- Bottom Tab Navigation (main app navigation)
- Breadcrumb Navigation (location and section context)
- Floating Action Button (quick access to primary actions)
- Drawer Navigation (secondary navigation and settings)

**States:** Default, Active, Hover, Disabled

**Usage Guidelines:** Use bottom tabs for primary navigation, breadcrumbs for deep navigation context, and floating action buttons for quick access to primary functions

#### Data Display Component

**Purpose:** Information visualization and data presentation

**Variants:**
- Cost Chart (recipe costing and price trends)
- Nutritional Breakdown (recipe nutritional information)
- Supplier Performance (supplier metrics and ratings)
- Order Status (order tracking and delivery updates)

**States:** Default, Loading, Error, Empty

**Usage Guidelines:** Use charts for data visualization, maintain consistent color coding, and provide interactive elements for data exploration

#### Notification Component

**Purpose:** User feedback and system communication

**Variants:**
- Success Toast (confirmation messages)
- Error Alert (error messages and warnings)
- Info Banner (system updates and notifications)
- Offline Indicator (connectivity status)

**States:** Default, Dismissible, Persistent

**Usage Guidelines:** Use appropriate notification types for different message types, provide clear action buttons, and ensure accessibility compliance

## Branding & Style Guide

### Visual Identity

**Brand Guidelines:** Maintain existing color scheme and visual identity while enhancing usability and functionality. The design will build upon the current visual foundation to ensure consistency and user familiarity while optimizing for mobile-first food service operations.

### Color Palette

| Color Type | Hex Code | Usage |
|------------|----------|-------|
| Primary | #2E7D32 | Main brand color, primary buttons, active states |
| Secondary | #FF6F00 | Accent color, highlights, call-to-action elements |
| Accent | #1976D2 | Interactive elements, links, secondary actions |
| Success | #4CAF50 | Positive feedback, confirmations, successful actions |
| Warning | #FF9800 | Cautions, important notices, pending states |
| Error | #F44336 | Errors, destructive actions, validation failures |
| Neutral | #424242, #757575, #BDBDBD, #F5F5F5 | Text, borders, backgrounds, disabled states |

### Typography

#### Font Families
- **Primary:** Inter (web-safe fallback: system-ui, -apple-system, sans-serif)
- **Secondary:** Roboto (web-safe fallback: system-ui, -apple-system, sans-serif)
- **Monospace:** 'SF Mono', 'Monaco', 'Inconsolata', monospace

#### Type Scale

| Element | Size | Weight | Line Height |
|---------|------|--------|-------------|
| H1 | 32px | 700 | 1.2 |
| H2 | 24px | 600 | 1.3 |
| H3 | 20px | 600 | 1.4 |
| Body | 16px | 400 | 1.5 |
| Small | 14px | 400 | 1.4 |

### Iconography

**Icon Library:** Material Design Icons with custom food service icons

**Usage Guidelines:**
- Use consistent icon sizing (24px for standard, 32px for touch targets)
- Maintain 4px padding around icons for touch accessibility
- Use filled icons for active states, outlined for inactive states
- Custom food service icons for recipe, supplier, and cost-related functions

### Spacing & Layout

**Grid System:** 8px base grid system with 16px, 24px, 32px, 48px, 64px spacing increments

**Spacing Scale:**
- xs: 4px (icon padding, fine details)
- sm: 8px (small gaps, compact layouts)
- md: 16px (standard spacing, card padding)
- lg: 24px (section spacing, form elements)
- xl: 32px (large gaps, page sections)
- xxl: 48px (major sections, page breaks)

## Accessibility Requirements

### Compliance Target

**Standard:** WCAG 2.1 AA compliance with additional considerations for food service environments

### Key Requirements

**Visual:**
- Color contrast ratios: Minimum 4.5:1 for normal text, 3:1 for large text, 3:1 for UI components
- Focus indicators: Clear 2px outline with 2px offset, high contrast colors for keyboard navigation
- Text sizing: Minimum 16px for body text, scalable text up to 200% without horizontal scrolling

**Interaction:**
- Keyboard navigation: Full keyboard accessibility for all interactive elements, logical tab order, skip links for main content
- Screen reader support: Semantic HTML, ARIA labels, descriptive alt text, proper heading hierarchy
- Touch targets: Minimum 44px touch targets, 8px spacing between interactive elements, gesture alternatives for complex interactions

**Content:**
- Alternative text: Descriptive alt text for all images, charts, and data visualizations
- Heading structure: Logical heading hierarchy (H1-H6), proper document outline
- Form labels: Clear, descriptive labels for all form inputs, error message association

### Testing Strategy

**Automated Testing:**
- axe-core integration for automated accessibility testing
- Color contrast validation tools
- Keyboard navigation testing scripts

**Manual Testing:**
- Screen reader testing with NVDA, JAWS, and VoiceOver
- Keyboard-only navigation testing
- High contrast mode testing
- Touch target size validation on actual devices

**User Testing:**
- Testing with users who have disabilities
- Kitchen environment testing with gloves and challenging conditions
- Low vision and motor impairment user testing

## Responsiveness Strategy

### Breakpoints

| Breakpoint | Min Width | Max Width | Target Devices |
|------------|-----------|-----------|----------------|
| Mobile | 320px | 767px | iPhone, Android phones, small tablets |
| Tablet | 768px | 1023px | iPad, Android tablets, small laptops |
| Desktop | 1024px | 1439px | Laptops, desktop monitors |
| Wide | 1440px | - | Large monitors, ultrawide displays |

### Adaptation Patterns

**Layout Changes:** 
- Mobile: Single column layout with bottom navigation, stacked cards, full-width components
- Tablet: Two-column layout with side navigation, grid-based cards, optimized spacing
- Desktop: Multi-column layout with top navigation, sidebar navigation, expanded data tables
- Wide: Enhanced multi-column layout with additional information panels, expanded charts

**Navigation Changes:**
- Mobile: Bottom tab navigation with floating action buttons
- Tablet: Side navigation drawer with bottom tab shortcuts
- Desktop: Top navigation bar with sidebar navigation
- Wide: Enhanced top navigation with additional quick access panels

**Content Priority:**
- Mobile: Essential information only, progressive disclosure, swipe gestures
- Tablet: Balanced information density, expanded cards, touch-optimized interactions
- Desktop: Full information density, expanded tables, hover states
- Wide: Maximum information density, multiple panels, advanced interactions

**Interaction Changes:**
- Mobile: Touch-optimized gestures, large touch targets, simplified interactions
- Tablet: Enhanced touch interactions, gesture alternatives, optimized spacing
- Desktop: Mouse and keyboard interactions, hover states, advanced shortcuts
- Wide: Enhanced mouse interactions, keyboard shortcuts, advanced navigation

## Animation & Micro-interactions

### Motion Principles

**Motion Principles:** Subtle, purposeful animations that enhance usability without distracting from core functionality. Animations should provide clear feedback for user actions, guide attention to important information, and create a sense of continuity between interface states. All animations must respect user preferences for reduced motion and maintain performance on mobile devices.

### Key Animations

- **Page Transitions:** Smooth slide transitions between screens (Duration: 300ms, Easing: ease-in-out)
- **Button Interactions:** Subtle scale and color changes for button presses (Duration: 150ms, Easing: ease-out)
- **Card Animations:** Gentle lift and shadow changes for card interactions (Duration: 200ms, Easing: ease-out)
- **Loading States:** Skeleton loading animations for data fetching (Duration: 1000ms, Easing: ease-in-out)
- **Form Validation:** Smooth error message appearance and field highlighting (Duration: 250ms, Easing: ease-out)
- **Offline Sync:** Subtle pulsing animation for synchronization status (Duration: 2000ms, Easing: ease-in-out)
- **Cost Updates:** Gentle highlight animation for cost changes (Duration: 400ms, Easing: ease-out)
- **Recipe Creation:** Step-by-step progress animation for recipe creation flow (Duration: 500ms, Easing: ease-in-out)

## Performance Considerations

### Performance Goals

- **Page Load:** Initial app load under 3 seconds on 3G networks, subsequent page loads under 1 second
- **Interaction Response:** Touch interactions respond within 100ms, form submissions within 500ms
- **Animation FPS:** Maintain 60fps for all animations and transitions, with fallback to 30fps on lower-end devices

### Design Strategies

**Performance Strategies:** Optimize for mobile performance with lazy loading, efficient image compression, and minimal JavaScript bundles. Implement offline-first architecture with smart caching strategies. Use progressive loading for data-heavy screens like cost analysis and reporting. Optimize touch interactions with immediate visual feedback and efficient event handling. Implement smart data synchronization to minimize network usage and battery drain.

## Next Steps

### Immediate Actions

1. **Stakeholder Review**: Present the UI/UX specification to key stakeholders for review and approval
2. **Design System Creation**: Begin creating the design system components in Figma with the specified color palette and typography
3. **Wireframe Development**: Create detailed wireframes for all key screens identified in the specification
4. **User Flow Prototyping**: Develop interactive prototypes for critical user flows including recipe creation and supplier management
5. **Accessibility Testing**: Begin accessibility testing with the specified WCAG 2.1 AA requirements
6. **Performance Planning**: Establish performance monitoring and optimization strategies for mobile devices
7. **Component Library Setup**: Create the component library with all specified variants and states

### Design Handoff Checklist

- [ ] All user flows documented
- [ ] Component inventory complete
- [ ] Accessibility requirements defined
- [ ] Responsive strategy clear
- [ ] Brand guidelines incorporated
- [ ] Performance goals established

## Checklist Results

*This section will be populated after running any UI/UX checklist to validate the specification completeness and quality.*
