# UX Improvement Tasks - Zintli Mobile App

**Created**: October 8, 2025  
**Priority System**: P0 (Critical) → P1 (High) → P2 (Medium) → P3 (Low)  
**Estimated Total Time**: 24-32 hours

---

## 🎯 Quick Wins (Start Here - 8 hours total)

These tasks have high impact and low effort. Complete these first for immediate UX improvements.

---

### Task QW-1: Make Ingredient Cards Tappable
**Priority**: P0 (Critical)  
**Effort**: 30 minutes  
**Impact**: High  
**File**: `zintli-mobile/app/(tabs)/ingredients.tsx`

#### Current State
- Ingredient cards display information but aren't interactive
- Users expect to tap cards to view/edit details

#### Requirements
1. Wrap ingredient card in `<Pressable>` component
2. Add `onPress` handler to navigate to edit/detail screen
3. Add chevron icon (`chevron-forward`) on the right side of card
4. Add visual feedback on press (opacity: 0.7)
5. Maintain existing card styling

#### Implementation Steps
```typescript
// Line 110-126 - Replace with:
<Pressable 
  key={ingredient.id} 
  style={styles.ingredientCard}
  onPress={() => router.push({
    pathname: '/edit-ingredient',
    params: { id: ingredient.id }
  })}
>
  <View style={styles.ingredientHeader}>
    <Ionicons name="nutrition" size={20} color={COLORS.primary} />
    <View style={styles.ingredientInfo}>
      <Text style={styles.ingredientName}>{ingredient.name}</Text>
      <Text style={styles.ingredientCategory}>{ingredient.category}</Text>
    </View>
    <View style={styles.ingredientBadge}>
      <Text style={styles.ingredientUnit}>{ingredient.preferred_unit}</Text>
    </View>
    {/* ADD THIS: */}
    <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
  </View>
  {/* ... rest of card ... */}
</Pressable>
```

#### Acceptance Criteria
- [ ] Tapping any ingredient card navigates to edit screen
- [ ] Card shows visual feedback on press (opacity change)
- [ ] Chevron icon appears on right side of each card
- [ ] Navigation preserves ingredient ID in params
- [ ] Works on both iOS and Android

#### Notes
- Create `/edit-ingredient.tsx` screen if it doesn't exist
- Pass ingredient ID through route params
- Use existing card styles, just wrap in Pressable

---

### Task QW-2: Implement Search Filtering (Ingredients)
**Priority**: P0 (Critical)  
**Effort**: 1.5 hours  
**Impact**: High  
**File**: `zintli-mobile/app/(tabs)/ingredients.tsx`

#### Current State
- Search bar exists but only logs to console (line 71-75)
- No actual filtering happens

#### Requirements
1. Implement real-time text filtering on ingredient list
2. Search should match: name, category, supplier name
3. Case-insensitive search
4. Show result count
5. Show helpful message when no results found
6. Clear button in search field

#### Implementation Steps

**Step 1**: Add search state and filter logic
```typescript
// After line 13, add:
const [searchQuery, setSearchQuery] = useState('');

// Add filter function:
const filteredIngredients = ingredients.filter((ingredient) => {
  if (!searchQuery.trim()) return true;
  
  const query = searchQuery.toLowerCase();
  const name = ingredient.name.toLowerCase();
  const category = ingredient.category.toLowerCase();
  const supplier = ingredient.supplier?.name.toLowerCase() || '';
  
  return name.includes(query) || 
         category.includes(query) || 
         supplier.includes(query);
});
```

**Step 2**: Update search input (line 67-76)
```typescript
<View style={styles.searchBar}>
  <Ionicons name="search" size={20} color={COLORS.textMuted} />
  <TextInput
    style={styles.searchInput}
    placeholder="Search ingredients..."
    placeholderTextColor={COLORS.textMuted}
    value={searchQuery}
    onChangeText={setSearchQuery}
  />
  {searchQuery.length > 0 && (
    <Pressable onPress={() => setSearchQuery('')}>
      <Ionicons name="close-circle" size={20} color={COLORS.textMuted} />
    </Pressable>
  )}
</View>
```

**Step 3**: Add result count and empty search state
```typescript
// After search bar, add:
{searchQuery.length > 0 && (
  <Text style={styles.searchResults}>
    Found {filteredIngredients.length} ingredient{filteredIngredients.length !== 1 ? 's' : ''}
  </Text>
)}

// In empty state (line 130-143), check if it's due to search:
{filteredIngredients.length === 0 && ingredients.length > 0 ? (
  <View style={styles.emptyState}>
    <Ionicons name="search-outline" size={48} color={COLORS.textMuted} />
    <Text style={styles.emptyText}>No ingredients found</Text>
    <Text style={styles.emptySubtext}>
      Try a different search term
    </Text>
    <Pressable 
      style={styles.emptyButton}
      onPress={() => setSearchQuery('')}
    >
      <Text style={styles.emptyButtonText}>Clear Search</Text>
    </Pressable>
  </View>
) : filteredIngredients.length === 0 ? (
  // Original empty state
) : null}
```

**Step 4**: Use filtered list in render
```typescript
// Line 107-128: Change from {ingredients.map(...)} to:
{filteredIngredients.map((ingredient) => (...))}
```

#### Acceptance Criteria
- [ ] Typing in search box filters list in real-time
- [ ] Search matches ingredient name, category, and supplier
- [ ] Clear button (X) appears when text is entered
- [ ] Result count displays: "Found 5 ingredients"
- [ ] Empty search state shows when no matches
- [ ] Case-insensitive search
- [ ] Debouncing is NOT needed (list is small, AsyncStorage is fast)

#### Testing Checklist
- [ ] Search "tom" finds "Tomatoes"
- [ ] Search "vegeta" finds all vegetables
- [ ] Search "fresh foods" finds ingredients from that supplier
- [ ] Clear button removes search and shows all ingredients
- [ ] Empty search state allows clearing search

---

### Task QW-3: Implement Category Filters
**Priority**: P0 (Critical)  
**Effort**: 1 hour  
**Impact**: High  
**File**: `zintli-mobile/app/(tabs)/ingredients.tsx`

#### Current State
- Filter buttons exist (line 78-103) but only change visual state
- No actual filtering logic

#### Requirements
1. Filter buttons actually filter the ingredient list
2. Combine with search filter (both active simultaneously)
3. Show count on each filter button
4. Visual feedback for active filter
5. "All" shows everything

#### Implementation Steps

**Step 1**: Update filter logic to work with data
```typescript
// Line 78-103: Keep selectedFilter state, add filtering:

// After filteredIngredients from search, add category filter:
const displayedIngredients = filteredIngredients.filter((ingredient) => {
  if (selectedFilter === 'all') return true;
  return ingredient.category.toLowerCase() === selectedFilter;
});

// Calculate counts for badges:
const categoryCounts = {
  all: ingredients.length,
  vegetables: ingredients.filter(i => i.category.toLowerCase() === 'vegetables').length,
  meat: ingredients.filter(i => i.category.toLowerCase() === 'meat').length,
  dairy: ingredients.filter(i => i.category.toLowerCase() === 'dairy').length,
  grains: ingredients.filter(i => i.category.toLowerCase() === 'grains').length,
  spices: ingredients.filter(i => i.category.toLowerCase() === 'spices').length,
  other: ingredients.filter(i => i.category.toLowerCase() === 'other').length,
};
```

**Step 2**: Add count badges to filter buttons
```typescript
<View style={styles.filterRow}>
  <Pressable 
    style={[styles.filterButton, selectedFilter !== 'all' && styles.filterButtonInactive]}
    onPress={() => setSelectedFilter('all')}
  >
    <Text style={[styles.filterText, selectedFilter !== 'all' && styles.filterTextInactive]}>
      All ({categoryCounts.all})
    </Text>
  </Pressable>
  <Pressable 
    style={[styles.filterButton, selectedFilter !== 'vegetables' && styles.filterButtonInactive]}
    onPress={() => setSelectedFilter('vegetables')}
  >
    <Text style={[styles.filterText, selectedFilter !== 'vegetables' && styles.filterTextInactive]}>
      Vegetables ({categoryCounts.vegetables})
    </Text>
  </Pressable>
  {/* Repeat for all categories */}
</View>
```

**Step 3**: Make filter row horizontally scrollable
```typescript
// Wrap filter row in ScrollView:
<ScrollView 
  horizontal 
  showsHorizontalScrollIndicator={false}
  contentContainerStyle={styles.filterScrollContent}
>
  <View style={styles.filterRow}>
    {/* Filter buttons */}
  </View>
</ScrollView>

// Update styles:
filterScrollContent: {
  paddingRight: 24,
},
filterRow: {
  flexDirection: 'row',
  gap: 8,
  paddingLeft: 24, // For consistency
},
```

**Step 4**: Use displayedIngredients in render
```typescript
// Line 107: Change from {filteredIngredients.map...} to:
{displayedIngredients.map((ingredient) => (...))}
```

#### Acceptance Criteria
- [ ] Clicking filter button filters ingredient list
- [ ] Counts show on each filter button
- [ ] Active filter has visual distinction (filled background)
- [ ] "All" button shows total ingredient count
- [ ] Filters work with search (both active simultaneously)
- [ ] Filter row scrolls horizontally if needed
- [ ] Empty count filters (0) still display but are obvious

#### Testing Checklist
- [ ] Click "Vegetables" → only vegetables show
- [ ] Search "tom" + "Vegetables" filter → shows only vegetable tomatoes
- [ ] All filter counts add up correctly
- [ ] Switching filters clears previous selection
- [ ] "All" button shows everything

---

### Task QW-4: Add Delete Confirmations
**Priority**: P0 (Critical)  
**Effort**: 2 hours  
**Impact**: High  
**Files**: Multiple (users, ingredients, recipes, organizations)

#### Current State
- Deletions happen immediately without confirmation
- No way to undo accidental deletions

#### Requirements
1. Show confirmation dialog before all delete operations
2. Use destructive styling (red text/buttons)
3. Show consequences in dialog (e.g., "Used in 3 recipes")
4. Consistent pattern across all delete actions
5. Option to cancel

#### Implementation Steps

**Step 1**: Create reusable confirmation utility
```typescript
// Create: zintli-mobile/src/utils/confirmDelete.ts

import { Alert } from 'react-native';

interface ConfirmDeleteOptions {
  title: string;
  message: string;
  itemName: string;
  consequences?: string;
  onConfirm: () => void | Promise<void>;
}

export const confirmDelete = ({
  title,
  message,
  itemName,
  consequences,
  onConfirm,
}: ConfirmDeleteOptions) => {
  const fullMessage = consequences 
    ? `${message}\n\n${consequences}\n\nThis action cannot be undone.`
    : `${message}\n\nThis action cannot be undone.`;

  Alert.alert(
    title,
    fullMessage,
    [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await onConfirm();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete. Please try again.');
          }
        },
      },
    ],
    { cancelable: true }
  );
};
```

**Step 2**: Apply to edit-user.tsx (example)
```typescript
// In edit-user.tsx, replace direct delete with:
import { confirmDelete } from '../src/utils/confirmDelete';

const handleDelete = async () => {
  confirmDelete({
    title: 'Delete User',
    message: `Are you sure you want to delete ${user.name}?`,
    itemName: user.name,
    consequences: 'All data associated with this user will be removed.',
    onConfirm: async () => {
      const backendService = await import('../src/services/backend');
      await backendService.default.deleteUser(userId);
      console.log('✅ User deleted');
      router.back();
    },
  });
};
```

**Step 3**: Apply to organization deletions
```typescript
// In manage-organization.tsx:
confirmDelete({
  title: 'Delete Organization',
  message: `Delete ${organization.name}?`,
  itemName: organization.name,
  consequences: `This will delete:\n• ${organization.users_count} users\n• ${organization.recipes_count} recipes\n• All shopping lists\n• All data`,
  onConfirm: async () => {
    // Delete logic
  },
});
```

**Step 4**: Apply to ingredient deletions (future)
```typescript
// When you add delete to ingredients:
confirmDelete({
  title: 'Delete Ingredient',
  message: `Delete ${ingredient.name}?`,
  itemName: ingredient.name,
  consequences: usedInRecipes > 0 
    ? `⚠️ Used in ${usedInRecipes} recipe${usedInRecipes > 1 ? 's' : ''}. Recipes will have missing ingredients.`
    : undefined,
  onConfirm: async () => {
    // Delete logic
  },
});
```

#### Files to Update
- [ ] `app/edit-user.tsx` - User deletion
- [ ] `app/manage-organization.tsx` - Organization deletion  
- [ ] `app/edit-supplier.tsx` - Supplier deletion
- [ ] Future: `app/edit-ingredient.tsx` - Ingredient deletion
- [ ] Future: `app/edit-recipe.tsx` - Recipe deletion

#### Acceptance Criteria
- [ ] All delete actions show confirmation dialog
- [ ] Dialog shows item name being deleted
- [ ] Consequences are clearly stated (if any)
- [ ] Delete button has destructive styling (red)
- [ ] Cancel button dismisses without action
- [ ] "Cannot be undone" warning is present
- [ ] Tapping outside dialog cancels (Android)

#### Testing Checklist
- [ ] Try deleting user → confirmation appears
- [ ] Cancel → nothing happens
- [ ] Delete → user is removed
- [ ] Delete organization → shows user/recipe counts
- [ ] All platforms (iOS/Android) show proper styling

---

### Task QW-5: Improve Card Visual Hierarchy
**Priority**: P1 (High)  
**Effort**: 1 hour  
**Impact**: Medium  
**File**: `zintli-mobile/app/(tabs)/ingredients.tsx`

#### Current State
- All text in ingredient cards has similar weight
- Cost information not prominent
- Hard to scan list quickly

#### Requirements
1. Larger, bolder ingredient name
2. Prominent cost display
3. Category as subtle secondary info
4. Visual indicator for nutritional data status
5. Consistent spacing and alignment

#### Implementation Steps

**Step 1**: Update ingredientCard layout
```typescript
// Lines 110-126: Replace with improved hierarchy:

<Pressable 
  key={ingredient.id} 
  style={styles.ingredientCard}
  onPress={() => router.push({
    pathname: '/edit-ingredient',
    params: { id: ingredient.id }
  })}
>
  <View style={styles.ingredientHeader}>
    <View style={styles.ingredientIconBadge}>
      <Ionicons 
        name={ingredient.nutritional_values ? "nutrition" : "nutrition-outline"} 
        size={24} 
        color={ingredient.nutritional_values ? COLORS.primary : COLORS.textMuted} 
      />
    </View>
    <View style={styles.ingredientMainInfo}>
      <Text style={styles.ingredientName}>{ingredient.name}</Text>
      <Text style={styles.ingredientMeta}>
        {ingredient.category} • {ingredient.preferred_unit}
      </Text>
    </View>
    <View style={styles.ingredientCostBadge}>
      {ingredient.supplier ? (
        <>
          <Text style={styles.costValue}>
            ${ingredient.supplier.unit_cost.toFixed(2)}
          </Text>
          <Text style={styles.costUnit}>/{ingredient.preferred_unit}</Text>
        </>
      ) : (
        <Text style={styles.noCost}>No cost</Text>
      )}
    </View>
    <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
  </View>
  {ingredient.supplier && (
    <View style={styles.ingredientFooter}>
      <Ionicons name="business-outline" size={12} color={COLORS.textMuted} />
      <Text style={styles.supplierName}>{ingredient.supplier.name}</Text>
    </View>
  )}
</Pressable>
```

**Step 2**: Update styles
```typescript
// Add/update these styles:

ingredientCard: {
  backgroundColor: COLORS.backgroundLight,
  borderRadius: 12,
  padding: 16,
  borderWidth: 1,
  borderColor: COLORS.border,
  gap: 12,
},
ingredientHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 12,
},
ingredientIconBadge: {
  width: 40,
  height: 40,
  borderRadius: 20,
  backgroundColor: COLORS.primary + '15',
  alignItems: 'center',
  justifyContent: 'center',
},
ingredientMainInfo: {
  flex: 1,
  gap: 4,
},
ingredientName: {
  fontSize: 18, // Increased from 16
  fontWeight: '700', // Bolder
  color: COLORS.foreground,
},
ingredientMeta: {
  fontSize: 13,
  color: COLORS.textSecondary,
},
ingredientCostBadge: {
  alignItems: 'flex-end',
  gap: 2,
},
costValue: {
  fontSize: 18,
  fontWeight: '700',
  color: COLORS.accent,
},
costUnit: {
  fontSize: 12,
  color: COLORS.textMuted,
},
noCost: {
  fontSize: 14,
  color: COLORS.textMuted,
  fontStyle: 'italic',
},
ingredientFooter: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 6,
  paddingTop: 8,
  borderTopWidth: 1,
  borderTopColor: COLORS.border,
},
supplierName: {
  fontSize: 12,
  color: COLORS.textSecondary,
},
```

#### Acceptance Criteria
- [ ] Ingredient name is largest, boldest text
- [ ] Cost is prominently displayed on right
- [ ] Nutritional status shown via icon (filled vs outline)
- [ ] Category and unit shown as secondary info
- [ ] Supplier info in footer section (subtle)
- [ ] Clear visual separation between sections
- [ ] Consistent alignment across all cards

#### Visual Hierarchy (Top to Bottom)
1. **Primary**: Ingredient name (18px, bold)
2. **Secondary**: Cost (18px, accent color)
3. **Tertiary**: Category + unit (13px, muted)
4. **Footer**: Supplier (12px, very muted)

---

## 🔥 High Priority Tasks (P1) - 10 hours total

---

### Task P1-1: Implement Recipe Search
**Priority**: P1 (High)  
**Effort**: 1.5 hours  
**Impact**: High  
**File**: `zintli-mobile/app/(tabs)/recipes.tsx`

#### Requirements
Same as QW-2 (Ingredient Search) but for recipes:
- Search by recipe name
- Search by ingredients used
- Search by tags
- Show result count
- Clear button

#### Implementation
Follow same pattern as Task QW-2, adapted for recipes data structure.

#### Acceptance Criteria
- [ ] Search filters recipe list in real-time
- [ ] Matches recipe name, ingredients, and tags
- [ ] Clear button works
- [ ] Result count displays
- [ ] Empty search state with clear option

---

### Task P1-2: Make Recipe Cards Tappable
**Priority**: P1 (High)  
**Effort**: 30 minutes  
**Impact**: High  
**File**: `zintli-mobile/app/(tabs)/recipes.tsx`

#### Requirements
Same as QW-1 but for recipes:
- Wrap recipe card in Pressable
- Navigate to recipe detail
- Add chevron icon
- Visual feedback on press

#### Implementation
```typescript
// Line 67-91: Wrap existing recipe card:
<Pressable 
  style={styles.recipeCard}
  onPress={() => router.push({
    pathname: '/recipe-detail',
    params: { id: recipe.id }
  })}
>
  {/* Existing card content */}
  <View style={styles.recipeHeader}>
    {/* ... */}
    <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
  </View>
</Pressable>
```

#### Acceptance Criteria
- [ ] Tapping recipe card navigates to detail
- [ ] Chevron icon on right side
- [ ] Press feedback visible
- [ ] Works with real recipe data

---

### Task P1-3: Add Dashboard Trend Indicators
**Priority**: P1 (High)  
**Effort**: 2 hours  
**Impact**: Medium  
**File**: `zintli-mobile/app/(tabs)/index.tsx`

#### Current State
- Dashboard shows monthly spending chart
- No context: Is $14k good or bad?
- No insights to drive action

#### Requirements
1. Calculate month-over-month trend
2. Add visual trend indicator (↑ or ↓)
3. Color-code based on budget (if available)
4. Add contextual insight message
5. Make actionable (link to suppliers or reports)

#### Implementation Steps

**Step 1**: Calculate trends
```typescript
// After line 20, add trend calculations:

const calculateTrend = () => {
  if (monthlySpending.length < 2) return null;
  
  const current = monthlySpending[monthlySpending.length - 1].amount;
  const previous = monthlySpending[monthlySpending.length - 2].amount;
  const change = current - previous;
  const percentChange = (change / previous) * 100;
  
  return {
    amount: change,
    percent: percentChange,
    direction: change > 0 ? 'up' : 'down',
  };
};

const trend = calculateTrend();
const average = monthlySpending.reduce((sum, m) => sum + m.amount, 0) / monthlySpending.length;
```

**Step 2**: Add trend display
```typescript
// After line 116 (cardSubtitle), add:
{trend && (
  <View style={styles.trendBadge}>
    <Ionicons 
      name={trend.direction === 'up' ? 'trending-up' : 'trending-down'} 
      size={16} 
      color={trend.direction === 'up' ? COLORS.error : COLORS.success} 
    />
    <Text style={[
      styles.trendText,
      { color: trend.direction === 'up' ? COLORS.error : COLORS.success }
    ]}>
      {Math.abs(trend.percent).toFixed(1)}%
    </Text>
  </View>
)}
```

**Step 3**: Add insight message
```typescript
// After chart summary (line 149), add:
<View style={styles.insightCard}>
  <Ionicons name="bulb" size={20} color={COLORS.accent} />
  <View style={styles.insightContent}>
    <Text style={styles.insightText}>
      {trend && trend.direction === 'up' 
        ? `Spending increased by ${Math.abs(trend.percent).toFixed(1)}% this month. Review supplier prices for savings opportunities.`
        : trend && trend.direction === 'down'
        ? `Great! Spending decreased by ${Math.abs(trend.percent).toFixed(1)}% this month.`
        : `Spending is stable. Keep monitoring trends.`}
    </Text>
  </View>
  <Pressable onPress={() => router.push('/(tabs)/suppliers')}>
    <Ionicons name="arrow-forward" size={20} color={COLORS.accent} />
  </Pressable>
</View>
```

**Step 4**: Add styles
```typescript
trendBadge: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 4,
  backgroundColor: COLORS.background,
  paddingVertical: 4,
  paddingHorizontal: 8,
  borderRadius: 6,
},
trendText: {
  fontSize: 12,
  fontWeight: '600',
},
insightCard: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 12,
  backgroundColor: COLORS.accent + '15',
  padding: 12,
  borderRadius: 8,
  marginTop: 8,
},
insightContent: {
  flex: 1,
},
insightText: {
  fontSize: 13,
  color: COLORS.foreground,
  lineHeight: 18,
},
```

#### Acceptance Criteria
- [ ] Trend percentage shows in chart header
- [ ] Up arrow (red) for increases, down (green) for decreases
- [ ] Insight message updates based on trend
- [ ] Message is actionable (links to relevant screen)
- [ ] Handles edge cases (only 1 month of data)
- [ ] Percentage calculated correctly (month-over-month)

#### Testing Checklist
- [ ] Add test data with increasing trend → shows red up arrow
- [ ] Add test data with decreasing trend → shows green down arrow
- [ ] Click insight arrow → navigates to suppliers
- [ ] Insight message is relevant and helpful

---

### Task P1-4: Add Loading States
**Priority**: P1 (High)  
**Effort**: 3 hours  
**Impact**: Medium  
**Files**: Multiple screens

#### Current State
- AsyncStorage loads can take 100-500ms
- No feedback during initialization
- Users see empty state briefly, then data appears (jarring)

#### Requirements
1. Skeleton screens during data load
2. Loading indicator on pull-to-refresh
3. Shimmer effect for skeleton
4. Consistent pattern across all list screens

#### Implementation Steps

**Step 1**: Create skeleton component
```typescript
// Create: zintli-mobile/src/components/SkeletonCard.tsx

import { View, StyleSheet, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import COLORS from '../constants/colors';

interface SkeletonCardProps {
  height?: number;
  style?: any;
}

export const SkeletonCard = ({ height = 100, style }: SkeletonCardProps) => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View style={[styles.skeleton, { height, opacity }, style]} />
  );
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});
```

**Step 2**: Add loading state to ingredients screen
```typescript
// In ingredients.tsx, add loading state:
const [loading, setLoading] = useState(true);

const loadIngredients = async () => {
  setLoading(true);
  console.log('🥬 Loading ingredients...');
  const backendService = await import('../../src/services/backend');
  const allIngredients = await backendService.default.getIngredients();
  console.log('📦 Loaded ingredients:', allIngredients.length);
  setIngredients(allIngredients);
  setLoading(false);
};

// In render, show skeletons while loading:
{loading ? (
  <View style={styles.ingredientsList}>
    {[1, 2, 3, 4, 5].map((i) => (
      <SkeletonCard key={i} height={80} style={{ marginBottom: 12 }} />
    ))}
  </View>
) : displayedIngredients.length > 0 ? (
  // Actual ingredients list
) : (
  // Empty state
)}
```

**Step 3**: Apply to all list screens
- [ ] ingredients.tsx
- [ ] recipes.tsx
- [ ] shopping.tsx
- [ ] users.tsx
- [ ] suppliers.tsx

**Step 4**: Add inline loading for actions
```typescript
// For save/create actions, add button loading state:
const [saving, setSaving] = useState(false);

const handleCreate = async () => {
  setSaving(true);
  try {
    // Save logic
  } finally {
    setSaving(false);
  }
};

// In button:
<Pressable 
  style={[styles.saveButton, saving && styles.saveButtonDisabled]} 
  onPress={handleCreate}
  disabled={saving}
>
  {saving ? (
    <ActivityIndicator size="small" color={COLORS.background} />
  ) : (
    <Text style={styles.saveButtonText}>Save</Text>
  )}
</Pressable>
```

#### Acceptance Criteria
- [ ] Skeleton screens show during initial load
- [ ] Shimmer animation runs on skeletons
- [ ] Pull-to-refresh shows loading indicator
- [ ] Save buttons show spinner when saving
- [ ] Loading states don't flash (minimum 300ms)
- [ ] Consistent loading pattern across all screens

---

### Task P1-5: Add Offline Mode Indicator
**Priority**: P1 (High)  
**Effort**: 2 hours  
**Impact**: Medium  
**Files**: App-wide (create context/provider)

#### Current State
- App uses AsyncStorage (offline-capable)
- No indication of offline status
- Users don't know if data is synced

#### Requirements
1. Detect network status
2. Show offline badge in app header
3. Show sync status indicator
4. Queue for future sync (preparation)
5. Persistent across all screens

#### Implementation Steps

**Step 1**: Create offline context
```typescript
// Create: zintli-mobile/src/contexts/OfflineContext.tsx

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import NetInfo from '@react-native-community/netinfo';

interface OfflineContextType {
  isOffline: boolean;
  pendingChanges: number;
}

const OfflineContext = createContext<OfflineContextType>({
  isOffline: false,
  pendingChanges: 0,
});

export const useOffline = () => useContext(OfflineContext);

export const OfflineProvider = ({ children }: { children: ReactNode }) => {
  const [isOffline, setIsOffline] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(0);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOffline(!state.isConnected);
    });

    return () => unsubscribe();
  }, []);

  return (
    <OfflineContext.Provider value={{ isOffline, pendingChanges }}>
      {children}
    </OfflineContext.Provider>
  );
};
```

**Step 2**: Add to app root
```typescript
// In app/_layout.tsx:
import { OfflineProvider } from '../src/contexts/OfflineContext';

export default function RootLayout() {
  return (
    <OfflineProvider>
      {/* Existing layout */}
    </OfflineProvider>
  );
}
```

**Step 3**: Create offline banner component
```typescript
// Create: zintli-mobile/src/components/OfflineBanner.tsx

import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOffline } from '../contexts/OfflineContext';
import COLORS from '../constants/colors';

export const OfflineBanner = () => {
  const { isOffline, pendingChanges } = useOffline();

  if (!isOffline) return null;

  return (
    <View style={styles.banner}>
      <Ionicons name="cloud-offline" size={16} color={COLORS.foreground} />
      <Text style={styles.text}>
        Offline Mode
        {pendingChanges > 0 && ` • ${pendingChanges} pending changes`}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: COLORS.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.background,
  },
});
```

**Step 4**: Add to screens
```typescript
// In each tab screen's header section, add:
import { OfflineBanner } from '../../src/components/OfflineBanner';

// After header View:
<OfflineBanner />
```

#### Dependencies
```bash
npm install @react-native-community/netinfo
# or
yarn add @react-native-community/netinfo
```

#### Acceptance Criteria
- [ ] Banner shows when device is offline
- [ ] Banner hides when device is online
- [ ] Offline status detected within 2 seconds
- [ ] Banner appears on all screens
- [ ] Future: Shows pending changes count (prep for sync)

---

## 📋 Medium Priority Tasks (P2) - 8 hours total

---

### Task P2-1: Implement Batch Operations (Ingredients)
**Priority**: P2 (Medium)  
**Effort**: 4 hours  
**Impact**: Medium  
**File**: `zintli-mobile/app/(tabs)/ingredients.tsx`

#### Requirements
1. Long-press ingredient card to enter selection mode
2. Show checkboxes when in selection mode
3. Multi-select capability
4. Batch actions bar at bottom (Delete, Export, Change Category)
5. "Select All" / "Deselect All" options
6. Cancel selection mode

#### Implementation Steps

**Step 1**: Add selection state
```typescript
const [selectionMode, setSelectionMode] = useState(false);
const [selectedIds, setSelectedIds] = useState<number[]>([]);

const toggleSelection = (id: number) => {
  setSelectedIds(prev => 
    prev.includes(id) 
      ? prev.filter(i => i !== id)
      : [...prev, id]
  );
};

const selectAll = () => {
  setSelectedIds(displayedIngredients.map(i => i.id!));
};

const deselectAll = () => {
  setSelectedIds([]);
};

const exitSelectionMode = () => {
  setSelectionMode(false);
  setSelectedIds([]);
};
```

**Step 2**: Update card with long-press
```typescript
<Pressable 
  style={styles.ingredientCard}
  onPress={() => {
    if (selectionMode) {
      toggleSelection(ingredient.id!);
    } else {
      router.push({ pathname: '/edit-ingredient', params: { id: ingredient.id } });
    }
  }}
  onLongPress={() => {
    setSelectionMode(true);
    toggleSelection(ingredient.id!);
  }}
>
  {selectionMode && (
    <View style={styles.checkbox}>
      <Ionicons 
        name={selectedIds.includes(ingredient.id!) ? "checkbox" : "square-outline"} 
        size={24} 
        color={selectedIds.includes(ingredient.id!) ? COLORS.primary : COLORS.textMuted} 
      />
    </View>
  )}
  {/* Rest of card */}
</Pressable>
```

**Step 3**: Add batch actions bar
```typescript
{selectionMode && (
  <View style={styles.batchActionsBar}>
    <View style={styles.batchHeader}>
      <Text style={styles.batchCount}>{selectedIds.length} selected</Text>
      <Pressable onPress={selectedIds.length === displayedIngredients.length ? deselectAll : selectAll}>
        <Text style={styles.batchAction}>
          {selectedIds.length === displayedIngredients.length ? 'Deselect All' : 'Select All'}
        </Text>
      </Pressable>
    </View>
    <View style={styles.batchButtons}>
      <Pressable style={styles.batchButton} onPress={exitSelectionMode}>
        <Ionicons name="close" size={20} color={COLORS.foreground} />
        <Text style={styles.batchButtonText}>Cancel</Text>
      </Pressable>
      <Pressable 
        style={[styles.batchButton, styles.batchButtonDanger]} 
        onPress={() => {
          confirmDelete({
            title: 'Delete Ingredients',
            message: `Delete ${selectedIds.length} ingredient${selectedIds.length > 1 ? 's' : ''}?`,
            itemName: `${selectedIds.length} items`,
            onConfirm: async () => {
              // Batch delete logic
              exitSelectionMode();
            },
          });
        }}
      >
        <Ionicons name="trash" size={20} color={COLORS.error} />
        <Text style={[styles.batchButtonText, { color: COLORS.error }]}>Delete</Text>
      </Pressable>
    </View>
  </View>
)}
```

#### Acceptance Criteria
- [ ] Long-press enters selection mode
- [ ] Checkboxes appear on all cards
- [ ] Multiple items can be selected
- [ ] Batch actions bar appears at bottom
- [ ] Select All / Deselect All works
- [ ] Cancel exits selection mode
- [ ] Delete shows confirmation with count
- [ ] Regular tap on card toggles selection (when in mode)

---

### Task P2-2: Add Smart Quick Actions
**Priority**: P2 (Medium)  
**Effort**: 4 hours  
**Impact**: Medium  
**File**: `zintli-mobile/app/(tabs)/index.tsx`

#### Requirements
1. Adapt quick actions based on user context
2. Show recently accessed items
3. Suggest next actions based on workflow
4. Personalized recommendations
5. Track user activity

#### Implementation Steps

**Step 1**: Create activity tracking
```typescript
// Create: zintli-mobile/src/services/activityTracker.ts

import AsyncStorage from '@react-native-async-storage/async-storage';

interface Activity {
  type: 'recipe' | 'ingredient' | 'shopping' | 'supplier';
  id: number;
  name: string;
  timestamp: string;
}

const ACTIVITY_KEY = '@zintli_recent_activity';

export const trackActivity = async (activity: Omit<Activity, 'timestamp'>) => {
  try {
    const existing = await AsyncStorage.getItem(ACTIVITY_KEY);
    const activities: Activity[] = existing ? JSON.parse(existing) : [];
    
    // Add new activity with timestamp
    activities.unshift({
      ...activity,
      timestamp: new Date().toISOString(),
    });
    
    // Keep only last 10
    const trimmed = activities.slice(0, 10);
    
    await AsyncStorage.setItem(ACTIVITY_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Failed to track activity:', error);
  }
};

export const getRecentActivity = async (): Promise<Activity[]> => {
  try {
    const data = await AsyncStorage.getItem(ACTIVITY_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};
```

**Step 2**: Track activity in screens
```typescript
// In recipe-detail.tsx:
import { trackActivity } from '../src/services/activityTracker';

useEffect(() => {
  if (recipe) {
    trackActivity({
      type: 'recipe',
      id: recipe.id,
      name: recipe.name,
    });
  }
}, [recipe]);
```

**Step 3**: Update dashboard quick actions
```typescript
// In index.tsx:
import { getRecentActivity } from '../../src/services/activityTracker';

const [recentActivity, setRecentActivity] = useState<any[]>([]);

useEffect(() => {
  loadRecentActivity();
}, []);

const loadRecentActivity = async () => {
  const activity = await getRecentActivity();
  setRecentActivity(activity.slice(0, 3)); // Top 3
};

// Replace static quick actions with:
<View style={styles.quickActions}>
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>Quick Actions</Text>
    {recentActivity.length > 0 && (
      <Text style={styles.sectionSubtitle}>Based on your activity</Text>
    )}
  </View>
  
  {recentActivity.length > 0 ? (
    <View style={styles.recentSection}>
      <Text style={styles.recentTitle}>Continue Working</Text>
      {recentActivity.map((item) => (
        <Pressable 
          key={`${item.type}-${item.id}`}
          style={styles.recentItem}
          onPress={() => navigateToItem(item)}
        >
          <Ionicons 
            name={getIconForType(item.type)} 
            size={20} 
            color={COLORS.primary} 
          />
          <Text style={styles.recentName}>{item.name}</Text>
          <Text style={styles.recentTime}>
            {formatTimeAgo(item.timestamp)}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
        </Pressable>
      ))}
    </View>
  ) : null}
  
  <View style={styles.actionsGrid}>
    {/* Original action buttons */}
  </View>
</View>
```

#### Acceptance Criteria
- [ ] Recent items tracked automatically
- [ ] Dashboard shows 3 most recent activities
- [ ] Tapping recent item navigates correctly
- [ ] Time ago formatted nicely ("2 min ago")
- [ ] Activity persists across app restarts
- [ ] Deduplicates same item (updates timestamp)

---

## 🚀 Advanced Tasks (P3) - When time allows

### Task P3-1: Nutritional Data Lookup
**Effort**: 8+ hours  
**Impact**: High (but requires external API)

Options:
1. USDA FoodData Central API
2. Nutritionix API
3. OpenFoodFacts API (free, crowdsourced)

### Task P3-2: Barcode OCR for Nutrition Labels
**Effort**: 12+ hours  
**Impact**: High

Would require:
- ML Kit or cloud OCR service
- Nutrition label parsing logic
- Field mapping to app structure

---

## 📝 Implementation Order Recommendation

### Week 1: Foundation
1. Task QW-1: Tappable cards (ingredients) - 30 min
2. Task QW-2: Search filtering (ingredients) - 1.5 hrs
3. Task QW-3: Category filters - 1 hr
4. Task QW-4: Delete confirmations - 2 hrs
5. Task QW-5: Card hierarchy - 1 hr
**Total: 6 hours**

### Week 2: Core Features
6. Task P1-1: Recipe search - 1.5 hrs
7. Task P1-2: Tappable recipe cards - 30 min
8. Task P1-3: Dashboard trends - 2 hrs
9. Task P1-4: Loading states - 3 hrs
10. Task P1-5: Offline indicator - 2 hrs
**Total: 9 hours**

### Week 3: Polish
11. Task P2-1: Batch operations - 4 hrs
12. Task P2-2: Smart quick actions - 4 hrs
**Total: 8 hours**

### Week 4+: Advanced
13. Task P3-1: Nutrition lookup (future)
14. Task P3-2: OCR (future)

---

## ✅ Testing Checklist Template

For each task, test:
- [ ] **Functionality**: Feature works as specified
- [ ] **Edge Cases**: Empty states, single item, many items
- [ ] **Visual**: Matches design, proper spacing, colors
- [ ] **Responsive**: Works on various screen sizes
- [ ] **Performance**: No lag, smooth animations
- [ ] **Cross-Platform**: Works on iOS and Android
- [ ] **Accessibility**: Readable text, proper contrast
- [ ] **Error Handling**: Graceful failures, helpful messages

---

## 📊 Success Metrics

Track these to measure UX improvements:

1. **Time to Complete Tasks**
   - Create ingredient: Target <2 min (currently ~3 min)
   - Find ingredient: Target <10 sec (currently 30+ sec with scrolling)

2. **Error Rate**
   - Accidental deletions: Target 0 (with confirmations)
   - Search no results: <20% (with good search)

3. **User Satisfaction**
   - App rating: Target 4.5+ stars
   - Feature requests for solved problems: Should decrease

4. **Engagement**
   - Daily active users: Should increase
   - Session length: Should increase with better features

---

## 🎯 Definition of Done

A task is complete when:
- [ ] Code implemented as specified
- [ ] All acceptance criteria met
- [ ] Tested on iOS and Android
- [ ] No console errors or warnings
- [ ] Pull request reviewed and approved
- [ ] Documentation updated (if needed)
- [ ] User-facing changes tested by product owner

---

**Questions?** Contact UX team before starting any task for clarification.

**Blocked?** Flag dependencies early so we can help unblock.

**Found a better way?** Propose improvements! These are guidelines, not gospel.

