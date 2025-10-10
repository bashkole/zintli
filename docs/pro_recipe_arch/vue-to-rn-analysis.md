# Vue.js to React Native Migration Analysis

## Overview

This document analyzes the existing Vue.js pages in the Tandoor codebase to identify which implementations are relevant for Zintli's React Native mobile app, flags those that should be removed, and creates a translation checklist for the React Native implementation.

---

## Page Analysis & Classification

### ✅ **RELEVANT FOR ZINTLI** - Core Professional Features

| Vue Page | RN Equivalent | Priority | Notes |
|----------|---------------|----------|-------|
| **RecipeViewPage.vue** | Recipe Detail Screen | HIGH | Core recipe viewing with professional layout |
| **IngredientEditorPage.vue** | Ingredient Management | HIGH | Professional ingredient catalog management |
| **ShoppingListPage.vue** | Shopping List Screen | HIGH | Site-scoped shopping list management |
| **SearchPage.vue** | Recipe Search | MEDIUM | Professional search with filters (simplified) |
| **ModelListPage.vue** | Generic List Screens | MEDIUM | Base for suppliers, ingredients, recipes |
| **ModelEditPage.vue** | Generic Edit Forms | MEDIUM | Base for recipe/ingredient editing |
| **ModelDeletePage.vue** | Delete Confirmations | LOW | Standard delete confirmation patterns |

### ❌ **NOT RELEVANT FOR ZINTLI** - Consumer Features

| Vue Page | Reason for Exclusion | Action |
|----------|---------------------|--------|
| **MealPlanPage.vue** | Consumer meal planning | REMOVE |
| **BooksPage.vue** | Consumer recipe books | REMOVE |
| **BookViewPage.vue** | Consumer book viewing | REMOVE |
| **WelcomePage.vue** | Consumer onboarding | REMOVE |
| **StartPage.vue** | Consumer home page | REMOVE |
| **TestPage.vue** | Development testing | REMOVE |
| **HelpPage.vue** | Generic help system | REMOVE |
| **404Page.vue** | Generic error page | REMOVE |

### ⚠️ **PARTIALLY RELEVANT** - Needs Adaptation

| Vue Page | RN Adaptation | Priority | Changes Needed |
|----------|---------------|----------|----------------|
| **SettingsPage.vue** | Professional Settings | MEDIUM | Remove consumer settings, add F&B settings |
| **PropertyEditorPage.vue** | Configuration Forms | LOW | Simplify for mobile, professional focus |
| **RecipeImportPage.vue** | Data Import | LOW | Professional import tools only |
| **DatabasePage.vue** | Admin Tools | LOW | F&B Director admin tools only |
| **SpaceSetupPage.vue** | Site Setup | MEDIUM | Multi-site setup for F&B operations |

---

## Missing Zintli-Specific Screens

### 🚨 **CRITICAL MISSING SCREENS**

| Missing Screen | Purpose | Priority |
|----------------|---------|----------|
| **Expense Tracking Dashboard** | Supplier expense analytics | HIGH |
| **Invoice Processing Screen** | Invoice submission and matching | HIGH |
| **MEP Builder Screen** | Production planning with multipliers | HIGH |
| **Cost Variance Alerts** | 15% cost increase notifications | HIGH |
| **Multi-Site Dashboard** | Cross-site overview for F&B Directors | HIGH |
| **Approval Workflow Screen** | Recipe approval/reversion interface | HIGH |
| **Supplier Performance Dashboard** | Supplier analytics and metrics | MEDIUM |
| **Production Batch Tracking** | Actual vs planned yield recording | MEDIUM |
| **Cross-Site Shopping Merge** | F&B Director procurement tools | MEDIUM |
| **Role-Based Dashboard** | Different interfaces per user role | HIGH |

### 📱 **MOBILE-SPECIFIC MISSING SCREENS**

| Missing Screen | Purpose | Priority |
|----------------|---------|----------|
| **Site Selection Screen** | Multi-site user site switching | HIGH |
| **Offline Sync Status** | Offline capability management | MEDIUM |
| **Voice Input Interface** | Hands-free ingredient entry | LOW |
| **Barcode Scanner Screen** | Ingredient lookup by barcode | MEDIUM |
| **Touch-Optimized Forms** | Mobile-optimized data entry | HIGH |

---

## Translation Checklist: Vue → React Native

### 🏗️ **Architecture Translation**

- [ ] **Replace Vue Router** → Expo Router file-based routing
- [ ] **Replace Vuetify Components** → Tamagui + NativeWind components
- [ ] **Replace Vue Composition API** → React hooks (useState, useEffect, etc.)
- [ ] **Replace Pinia Stores** → Zustand stores
- [ ] **Replace Vue i18n** → React Native i18n solution
- [ ] **Replace Vuetify Icons** → React Native Vector Icons

### 🎨 **UI Component Translation**

#### Data Tables → Mobile Lists
- [ ] **v-data-table-server** → FlashList with custom row components
- [ ] **v-data-table headers** → Mobile-optimized column headers
- [ ] **Table pagination** → Infinite scroll or pull-to-refresh
- [ ] **Table sorting** → Touch-friendly sort controls

#### Forms & Inputs
- [ ] **v-text-field** → Tamagui Input component
- [ ] **v-select** → Tamagui Select component
- [ ] **v-number-input** → Custom number input with validation
- [ ] **v-date-input** → React Native date picker
- [ ] **v-autocomplete** → Searchable dropdown component

#### Navigation & Layout
- [ ] **v-container** → SafeAreaView + ScrollView
- [ ] **v-row/v-col** → Flexbox layout system
- [ ] **v-card** → Tamagui Card component
- [ ] **v-dialog** → React Native Modal
- [ ] **v-menu** → ActionSheet or BottomSheet

#### Professional UI Patterns
- [ ] **Information-dense cards** → Compact professional layouts
- [ ] **Role-based interfaces** → Conditional UI rendering
- [ ] **Touch-optimized controls** → Large touch targets (44pt minimum)
- [ ] **Offline indicators** → Connection status components

### 📊 **Data Management Translation**

#### API Integration
- [ ] **Replace Vue API calls** → TanStack Query hooks
- [ ] **Replace Vue error handling** → React error boundaries
- [ ] **Replace Vue loading states** → React loading components
- [ ] **Add offline caching** → AsyncStorage + sync mechanisms

#### State Management
- [ ] **Replace Vue reactive state** → React useState/useReducer
- [ ] **Replace Vue computed properties** → React useMemo/useCallback
- [ ] **Replace Vue watchers** → React useEffect
- [ ] **Add mobile-specific state** → Offline mode, site selection

### 🔐 **Authentication & Permissions**

#### Role-Based Access
- [ ] **Replace Vue route guards** → Expo Router guards
- [ ] **Add role-based UI rendering** → Conditional component rendering
- [ ] **Add site-scoped data filtering** → API query parameters
- [ ] **Add permission-based actions** → Button/enabled state logic

### 📱 **Mobile-Specific Features**

#### Navigation
- [ ] **Add tab navigation** → Bottom tabs for main sections
- [ ] **Add stack navigation** → Recipe editing workflows
- [ ] **Add modal presentation** → Quick actions and forms
- [ ] **Add deep linking** → Recipe sharing and navigation

#### Performance
- [ ] **Add image optimization** → Expo Image with caching
- [ ] **Add list virtualization** → FlashList for large datasets
- [ ] **Add lazy loading** → React.lazy for non-critical screens
- [ ] **Add bundle optimization** → Code splitting by route

---

## Implementation Priority Matrix

### Phase 1: Core Professional Features (Weeks 1-4)
1. **Recipe Management**
   - Recipe detail view (from RecipeViewPage.vue)
   - Recipe editing (from ModelEditPage.vue)
   - Recipe search (simplified from SearchPage.vue)

2. **Ingredient Management**
   - Ingredient catalog (from IngredientEditorPage.vue)
   - Supplier management (new)

3. **Shopping Lists**
   - Site-scoped shopping lists (from ShoppingListPage.vue)
   - Shopping list management (new)

### Phase 2: Professional Workflows (Weeks 5-8)
1. **MEP Builder** (NEW)
2. **Expense Tracking** (NEW)
3. **Invoice Processing** (NEW)
4. **Multi-Site Dashboard** (NEW)

### Phase 3: Advanced Features (Weeks 9-12)
1. **Cost Variance Alerts** (NEW)
2. **Approval Workflows** (NEW)
3. **Supplier Performance** (NEW)
4. **Production Tracking** (NEW)

### Phase 4: Mobile Optimization (Weeks 13-16)
1. **Offline Capability**
2. **Voice Input**
3. **Barcode Scanning**
4. **Performance Optimization**

---

## File Structure Translation

### Vue Structure → React Native Structure

```
Vue Pages → RN Screens
├── RecipeViewPage.vue → app/(tabs)/recipes/[id].tsx
├── IngredientEditorPage.vue → app/(tabs)/ingredients/index.tsx
├── ShoppingListPage.vue → app/(tabs)/shopping/index.tsx
├── SearchPage.vue → app/(tabs)/recipes/search.tsx
└── SettingsPage.vue → app/(tabs)/settings/index.tsx

Vue Components → RN Components
├── components/display/ → components/ui/
├── components/inputs/ → components/forms/
└── components/dialogs/ → components/modals/

Vue Stores → RN Stores
├── stores/MessageStore.ts → stores/message.ts
├── stores/UserPreferenceStore.ts → stores/user.ts
└── stores/ → stores/ (Zustand)
```

---

## Quality Assurance Checklist

### Functionality
- [ ] All core professional workflows implemented
- [ ] Role-based access controls working
- [ ] Multi-site functionality operational
- [ ] Offline capability functional

### Performance
- [ ] App loads in <3 seconds
- [ ] Lists scroll smoothly (60fps)
- [ ] Images load efficiently
- [ ] Memory usage optimized

### User Experience
- [ ] Touch targets ≥44pt
- [ ] Professional information density
- [ ] Intuitive navigation patterns
- [ ] Consistent design language

### Technical
- [ ] TypeScript implementation
- [ ] Error boundaries implemented
- [ ] Testing coverage adequate
- [ ] Code quality standards met

---

## Risk Mitigation

### High-Risk Items
1. **Complex Vue Components** → Break into smaller RN components
2. **Desktop UI Patterns** → Redesign for mobile-first
3. **Consumer Features** → Ensure complete removal
4. **Data Model Changes** → Coordinate with backend API updates

### Mitigation Strategies
1. **Incremental Migration** → Migrate screen by screen
2. **Feature Flags** → Enable/disable features during development
3. **Parallel Development** → Keep Vue version running during migration
4. **User Testing** → Validate mobile UX with professional users

This analysis provides a comprehensive roadmap for translating the relevant Vue.js functionality to React Native while ensuring Zintli focuses on professional F&B operations rather than consumer features.
