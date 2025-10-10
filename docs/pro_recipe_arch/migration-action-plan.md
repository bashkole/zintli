# Migration Action Plan - Vue to React Native

## 🎯 **IMMEDIATE ACTIONS REQUIRED**

### 1. **REMOVE CONSUMER-FOCUSED PAGES** ❌

**Files to Delete/Archive:**
```
zintli/vue3/src/pages/
├── MealPlanPage.vue          # Consumer meal planning
├── BooksPage.vue             # Consumer recipe books  
├── BookViewPage.vue          # Consumer book viewing
├── WelcomePage.vue           # Consumer onboarding
├── StartPage.vue             # Consumer home page
├── TestPage.vue              # Development testing
├── HelpPage.vue              # Generic help system
└── 404Page.vue               # Generic error page
```

**Action:** Move these files to `archive/consumer-pages/` folder for reference but remove from active codebase.

### 2. **ADAPT PROFESSIONAL PAGES** ⚠️

**Files to Modify:**
```
zintli/vue3/src/pages/
├── SettingsPage.vue          # Remove consumer settings, add F&B settings
├── PropertyEditorPage.vue    # Simplify for mobile professional use
├── RecipeImportPage.vue      # Professional import tools only
├── DatabasePage.vue          # F&B Director admin tools only
└── SpaceSetupPage.vue        # Multi-site setup for F&B operations
```

### 3. **KEEP CORE PROFESSIONAL PAGES** ✅

**Files to Preserve for RN Translation:**
```
zintli/vue3/src/pages/
├── RecipeViewPage.vue        # Core recipe viewing
├── IngredientEditorPage.vue  # Professional ingredient management
├── ShoppingListPage.vue      # Site-scoped shopping lists
├── SearchPage.vue            # Professional search (simplified)
├── ModelListPage.vue         # Generic list screens
├── ModelEditPage.vue         # Generic edit forms
└── ModelDeletePage.vue       # Delete confirmations
```

---

## 🚨 **CRITICAL MISSING SCREENS** (Must Create)

### **HIGH PRIORITY - Core Professional Features**

| Missing Screen | File Path | Purpose | Dependencies |
|----------------|-----------|---------|--------------|
| **Expense Dashboard** | `app/(tabs)/reports/expense.tsx` | Supplier expense analytics | Invoice API, Expense records |
| **Invoice Processing** | `app/(tabs)/procurement/invoice.tsx` | Invoice submission & matching | Shopping list API, Supplier API |
| **MEP Builder** | `app/(tabs)/production/mep.tsx` | Production planning with multipliers | Recipe API, Ingredient API |
| **Cost Variance Alerts** | `app/(tabs)/alerts/cost-variance.tsx` | 15% cost increase notifications | Recipe API, Notification system |
| **Multi-Site Dashboard** | `app/(tabs)/dashboard/multi-site.tsx` | Cross-site overview for F&B Directors | Multi-site API, Analytics API |
| **Approval Workflow** | `app/(tabs)/approvals/workflow.tsx` | Recipe approval/reversion interface | Recipe API, User roles API |

### **MEDIUM PRIORITY - Advanced Features**

| Missing Screen | File Path | Purpose | Dependencies |
|----------------|-----------|---------|--------------|
| **Supplier Performance** | `app/(tabs)/suppliers/performance.tsx` | Supplier analytics & metrics | Supplier API, Performance API |
| **Production Tracking** | `app/(tabs)/production/batch.tsx` | Actual vs planned yield recording | Production API, Recipe API |
| **Cross-Site Shopping** | `app/(tabs)/shopping/merge.tsx` | F&B Director procurement tools | Shopping list API, Multi-site API |
| **Role Dashboard** | `app/(tabs)/dashboard/role.tsx` | Role-specific interfaces | User roles API, Dashboard API |

### **MOBILE-SPECIFIC MISSING SCREENS**

| Missing Screen | File Path | Purpose | Dependencies |
|----------------|-----------|---------|--------------|
| **Site Selection** | `app/(auth)/site-selection.tsx` | Multi-site user site switching | User API, Site API |
| **Offline Sync** | `app/(tabs)/settings/offline.tsx` | Offline capability management | Sync API, Storage API |
| **Voice Input** | `app/(tabs)/ingredients/voice.tsx` | Hands-free ingredient entry | Voice API, Ingredient API |
| **Barcode Scanner** | `app/(tabs)/ingredients/scanner.tsx` | Ingredient lookup by barcode | Camera API, Barcode API |

---

## 📋 **TRANSLATION CHECKLIST**

### **Phase 1: Core Screens (Weeks 1-4)**

#### Recipe Management
- [ ] **RecipeViewPage.vue** → `app/(tabs)/recipes/[id].tsx`
  - [ ] Replace Vue template with React Native components
  - [ ] Replace Vue Composition API with React hooks
  - [ ] Replace Vuetify with Tamagui components
  - [ ] Add mobile-optimized layout
  - [ ] Add role-based access controls
  - [ ] Add offline viewing capability

- [ ] **SearchPage.vue** → `app/(tabs)/recipes/search.tsx`
  - [ ] Simplify filters for mobile (remove complex desktop filters)
  - [ ] Replace v-data-table with FlashList
  - [ ] Add touch-optimized search interface
  - [ ] Remove consumer features (meal planning, favorites)
  - [ ] Add professional filters (cost, status, site)

#### Ingredient Management
- [ ] **IngredientEditorPage.vue** → `app/(tabs)/ingredients/index.tsx`
  - [ ] Replace complex table with mobile-friendly list
  - [ ] Add supplier management integration
  - [ ] Add cost tracking features
  - [ ] Add barcode scanning capability
  - [ ] Add voice input for quantities

#### Shopping Lists
- [ ] **ShoppingListPage.vue** → `app/(tabs)/shopping/index.tsx`
  - [ ] Add site-scoped functionality
  - [ ] Add supplier grouping
  - [ ] Add MEP integration
  - [ ] Add cross-site merge (F&B Director)
  - [ ] Add offline capability

### **Phase 2: Professional Workflows (Weeks 5-8)**

#### MEP Builder (NEW)
- [ ] **MEP Builder Screen** → `app/(tabs)/production/mep.tsx`
  - [ ] Recipe selection interface
  - [ ] Multiplier input controls
  - [ ] Ingredient flattening display
  - [ ] Add to shopping list functionality
  - [ ] Cost calculation display

#### Expense Tracking (NEW)
- [ ] **Expense Dashboard** → `app/(tabs)/reports/expense.tsx`
  - [ ] Supplier spending overview
  - [ ] Budget vs actual charts
  - [ ] Expense trend analysis
  - [ ] Variance alerts

- [ ] **Invoice Processing** → `app/(tabs)/procurement/invoice.tsx`
  - [ ] Invoice submission form
  - [ ] Shopping list matching
  - [ ] Discrepancy resolution
  - [ ] Approval workflow

#### Multi-Site Management (NEW)
- [ ] **Multi-Site Dashboard** → `app/(tabs)/dashboard/multi-site.tsx`
  - [ ] Cross-site overview
  - [ ] Site comparison charts
  - [ ] Consolidated reporting
  - [ ] Site switching interface

### **Phase 3: Advanced Features (Weeks 9-12)**

#### Approval Workflows (NEW)
- [ ] **Approval Workflow** → `app/(tabs)/approvals/workflow.tsx`
  - [ ] Recipe approval interface
  - [ ] Cost variance alerts
  - [ ] Reversion workflow
  - [ ] Notification system

#### Supplier Performance (NEW)
- [ ] **Supplier Performance** → `app/(tabs)/suppliers/performance.tsx`
  - [ ] Performance metrics dashboard
  - [ ] Delivery tracking
  - [ ] Quality ratings
  - [ ] Cost analysis

#### Production Tracking (NEW)
- [ ] **Production Tracking** → `app/(tabs)/production/batch.tsx`
  - [ ] Batch recording interface
  - [ ] Yield tracking
  - [ ] Actual vs planned comparison
  - [ ] Production feedback

### **Phase 4: Mobile Optimization (Weeks 13-16)**

#### Mobile-Specific Features
- [ ] **Site Selection** → `app/(auth)/site-selection.tsx`
  - [ ] Multi-site user interface
  - [ ] Site switching functionality
  - [ ] Role-based site access

- [ ] **Voice Input** → `app/(tabs)/ingredients/voice.tsx`
  - [ ] Voice recognition
  - [ ] Ingredient entry
  - [ ] Quantity input
  - [ ] Hands-free operation

- [ ] **Barcode Scanner** → `app/(tabs)/ingredients/scanner.tsx`
  - [ ] Camera integration
  - [ ] Barcode recognition
  - [ ] Ingredient lookup
  - [ ] Quick entry

- [ ] **Offline Sync** → `app/(tabs)/settings/offline.tsx`
  - [ ] Offline mode management
  - [ ] Sync status display
  - [ ] Conflict resolution
  - [ ] Background sync

---

## 🔧 **TECHNICAL IMPLEMENTATION TASKS**

### **Component Library Setup**
- [ ] Install and configure Tamagui
- [ ] Set up NativeWind (Tailwind for RN)
- [ ] Create base component library
- [ ] Set up theme system
- [ ] Configure icons (React Native Vector Icons)

### **State Management**
- [ ] Set up Zustand stores
- [ ] Configure TanStack Query
- [ ] Set up offline storage (AsyncStorage)
- [ ] Configure state persistence
- [ ] Set up background sync

### **Navigation Setup**
- [ ] Configure Expo Router
- [ ] Set up tab navigation
- [ ] Set up stack navigation
- [ ] Configure deep linking
- [ ] Set up navigation guards

### **API Integration**
- [ ] Set up API client
- [ ] Configure authentication
- [ ] Set up error handling
- [ ] Configure offline caching
- [ ] Set up background sync

### **Testing Setup**
- [ ] Configure Jest
- [ ] Set up React Native Testing Library
- [ ] Configure E2E testing
- [ ] Set up component testing
- [ ] Configure API mocking

---

## 📊 **PROGRESS TRACKING**

### **Completion Metrics**
- [ ] **Pages Removed**: 8/8 consumer pages archived
- [ ] **Pages Adapted**: 5/5 professional pages modified
- [ ] **Pages Translated**: 7/7 core pages to RN
- [ ] **New Screens Created**: 12/12 missing screens implemented
- [ ] **Mobile Features**: 4/4 mobile-specific features added

### **Quality Gates**
- [ ] All screens pass accessibility tests
- [ ] All screens work offline
- [ ] All screens support role-based access
- [ ] Performance meets requirements (<3s load time)
- [ ] Code coverage >80%

### **User Acceptance**
- [ ] F&B Director workflows validated
- [ ] Head Chef workflows validated
- [ ] Sous Chef workflows validated
- [ ] Mobile UX validated
- [ ] Offline capability validated

---

## 🚀 **DEPLOYMENT STRATEGY**

### **Phase 1: Core Features**
- Deploy recipe management
- Deploy ingredient management
- Deploy shopping lists
- User feedback collection

### **Phase 2: Professional Workflows**
- Deploy MEP builder
- Deploy expense tracking
- Deploy invoice processing
- User training sessions

### **Phase 3: Advanced Features**
- Deploy approval workflows
- Deploy supplier performance
- Deploy production tracking
- Full feature validation

### **Phase 4: Mobile Optimization**
- Deploy mobile-specific features
- Performance optimization
- Final user acceptance testing
- Production deployment

This action plan provides a clear roadmap for migrating from Vue.js to React Native while ensuring all critical professional features are implemented and consumer features are properly removed.
