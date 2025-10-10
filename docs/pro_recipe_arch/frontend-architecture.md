# Frontend Architecture - React Native Mobile App

## Overview

The Professional Recipe system frontend is a **React Native mobile application** built with **Expo**, designed for professional F&B operations. This represents a complete departure from Tandoor's desktop web interface, focusing on **mobile-first professional workflows** with **concise, information-dense interfaces**.

### Key Design Principles

1. **Mobile-First Professional UI**: Optimized for tablets and phones used in kitchen environments
2. **Information Density**: Concise, actionable information vs. Tandoor's consumer-friendly approach
3. **Role-Based Interface**: Different UI patterns for different user roles (F&B Director, Head Chef, etc.)
4. **Offline Capability**: Critical functions work offline with sync when connected
5. **Touch-Optimized**: Large touch targets, swipe gestures, voice input where appropriate

---

## Technology Stack

### Core Framework
- **React Native**: 0.72+ with Expo SDK 49+
- **Expo Router**: File-based routing with stack and tab navigation
- **TypeScript**: Full type safety throughout the application
- **Expo Dev Client**: Custom development build for production-ready features

### UI Framework & Components
- **NativeWind**: Tailwind CSS for React Native (shadcn-compatible)
- **shadcn/ui Components**: Adapted for React Native using:
  - **Tamagui**: Primary component library (shadcn-inspired for RN)
  - **React Native Elements**: Fallback components where needed
  - **React Native Paper**: Material Design components for complex UI patterns

### State Management
- **TanStack Query**: Server state management and caching
- **Zustand**: Client state management for UI state
- **React Hook Form**: Form state management with validation
- **Zod**: Schema validation for forms and API responses

### Navigation & Routing
- **Expo Router**: File-based routing with:
  - Stack navigation for workflows
  - Tab navigation for main sections
  - Modal presentation for quick actions
- **React Navigation**: Custom navigation patterns where needed

### Development & Build Tools
- **Expo CLI**: Development and build management
- **ESLint + Prettier**: Code formatting and linting
- **Flipper**: Debugging and development tools
- **EAS Build**: Cloud builds for iOS and Android

---

## Application Architecture

### Directory Structure

```
src/
├── app/                    # Expo Router file-based routing
│   ├── (auth)/            # Authentication stack
│   │   ├── login.tsx
│   │   └── _layout.tsx
│   ├── (tabs)/            # Main tab navigation
│   │   ├── recipes/
│   │   ├── ingredients/
│   │   ├── production/
│   │   ├── shopping/
│   │   └── reports/
│   ├── _layout.tsx        # Root layout
│   └── +not-found.tsx
├── components/            # Reusable UI components
│   ├── ui/               # shadcn-inspired components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   └── ...
│   ├── forms/            # Form-specific components
│   ├── lists/            # List and table components
│   └── charts/           # Data visualization components
├── hooks/                # Custom React hooks
├── lib/                  # Utilities and configurations
│   ├── api.ts           # API client configuration
│   ├── auth.ts          # Authentication utilities
│   ├── storage.ts       # AsyncStorage utilities
│   └── utils.ts         # General utilities
├── stores/               # Zustand stores
│   ├── auth.ts
│   ├── recipes.ts
│   └── ui.ts
├── types/                # TypeScript type definitions
├── constants/            # App constants and configuration
└── assets/               # Images, fonts, icons
```

### Component Architecture

#### shadcn/ui Component Strategy

**Primary Component Library**: Tamagui (shadcn-inspired for React Native)

```typescript
// Example: Professional Button Component
import { Button as TamaguiButton } from '@tamagui/button'
import { styled } from '@tamagui/core'

export const Button = styled(TamaguiButton, {
  name: 'Button',
  variants: {
    variant: {
      primary: {
        backgroundColor: '$blue10',
        borderColor: '$blue10',
      },
      secondary: {
        backgroundColor: '$gray5',
        borderColor: '$gray8',
      },
      danger: {
        backgroundColor: '$red10',
        borderColor: '$red10',
      },
      success: {
        backgroundColor: '$green10',
        borderColor: '$green10',
      }
    },
    size: {
      sm: {
        height: 32,
        paddingHorizontal: 12,
      },
      md: {
        height: 40,
        paddingHorizontal: 16,
      },
      lg: {
        height: 48,
        paddingHorizontal: 24,
      }
    }
  },
  defaultVariants: {
    variant: 'primary',
    size: 'md',
  },
})
```

#### Professional UI Patterns

**1. Information-Dense Cards**
```typescript
// Recipe Card - Concise professional view
interface RecipeCardProps {
  recipe: Recipe
  onPress: () => void
  showCost?: boolean
  showNutrition?: boolean
  showStatus?: boolean
}

// vs Tandoor's consumer-friendly card with large images
```

**2. Role-Based Interface Components**
```typescript
// F&B Director Dashboard
interface FBDirectorDashboard {
  multiSiteView: boolean
  costOverview: boolean
  approvalQueue: boolean
  crossSiteShopping: boolean
}

// Head Chef Interface
interface HeadChefInterface {
  recipeEditor: boolean
  costManagement: boolean
  productionPlanning: boolean
  nutritionTracking: boolean
}
```

---

## Navigation & Routing Strategy

### File-Based Routing Structure

```
app/
├── (auth)/
│   ├── login.tsx              # Login screen
│   ├── site-selection.tsx     # Multi-site user site selection
│   └── _layout.tsx           # Auth stack layout
├── (tabs)/
│   ├── recipes/
│   │   ├── index.tsx         # Recipe list
│   │   ├── [id]/
│   │   │   ├── index.tsx     # Recipe detail
│   │   │   ├── edit.tsx      # Recipe editor
│   │   │   └── versions/
│   │   │       └── [version].tsx
│   │   └── create.tsx        # New recipe
│   ├── ingredients/
│   │   ├── index.tsx         # Ingredient catalog
│   │   ├── [id].tsx          # Ingredient detail
│   │   └── suppliers/
│   ├── production/
│   │   ├── mep.tsx           # MEP builder
│   │   ├── planning.tsx      # Production planning
│   │   └── schedules.tsx     # Production schedules
│   ├── shopping/
│   │   ├── index.tsx         # Shopping list
│   │   ├── merge.tsx         # Cross-site merge (F&B only)
│   │   └── export.tsx        # Export options
│   ├── reports/
│   │   ├── costs.tsx         # Cost variance reports
│   │   ├── margins.tsx       # Margin analysis
│   │   └── nutrition.tsx     # Nutrition reports
│   └── _layout.tsx           # Tab layout
└── _layout.tsx               # Root layout
```

### Navigation Patterns

**1. Tab Navigation** (Main sections)
- Recipes
- Ingredients  
- Production
- Shopping
- Reports

**2. Stack Navigation** (Workflows)
- Recipe creation/editing workflow
- MEP building workflow
- Approval workflows
- Cross-site operations (F&B Director)

**3. Modal Presentation** (Quick actions)
- Quick ingredient search
- Recipe approval
- Shopping list item addition
- Cost variance alerts

---

## State Management Strategy

### Server State (TanStack Query)

```typescript
// API hooks for server state
export const useRecipes = (filters?: RecipeFilters) => {
  return useQuery({
    queryKey: ['recipes', filters],
    queryFn: () => api.recipes.list(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export const useRecipe = (id: string) => {
  return useQuery({
    queryKey: ['recipes', id],
    queryFn: () => api.recipes.get(id),
  })
}

export const useCreateRecipe = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.recipes.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
    },
  })
}
```

### Client State (Zustand)

```typescript
// UI state store
interface UIStore {
  currentSite: string | null
  selectedRecipes: string[]
  mepMultiplier: number
  offlineMode: boolean
  setCurrentSite: (siteId: string) => void
  toggleRecipeSelection: (recipeId: string) => void
  setMepMultiplier: (multiplier: number) => void
}

// Auth state store
interface AuthStore {
  user: User | null
  currentRole: Role | null
  availableSites: Site[]
  isAuthenticated: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => void
  switchSite: (siteId: string) => void
}
```

---

## Professional UI Design System

### Design Principles

**1. Information Density**
- Show maximum relevant information in minimal space
- Use compact tables, condensed cards, and efficient layouts
- Prioritize data over visual appeal

**2. Role-Based Interface**
- F&B Director: Multi-site overview, cost management, approvals
- Head Chef: Recipe management, production planning, cost control
- Sous Chef: Production execution, MEP building, shopping lists
- CDP/Cook: Recipe viewing, allergen awareness, production feedback

**3. Touch-Optimized Interactions**
- Large touch targets (minimum 44pt)
- Swipe gestures for common actions
- Voice input for hands-free operation
- Haptic feedback for confirmations

### Component Library

**Core Components (shadcn-inspired)**
```typescript
// Professional Data Table
<DataTable
  data={recipes}
  columns={[
    { key: 'title', label: 'Recipe' },
    { key: 'cost', label: 'Cost/Portion', format: 'currency' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'lastModified', label: 'Modified', format: 'relative' }
  ]}
  onRowPress={handleRecipePress}
  selectable={true}
  sortable={true}
/>

// Cost Variance Alert
<Alert variant="warning">
  <AlertIcon name="alert-triangle" />
  <AlertTitle>Cost Increase Detected</AlertTitle>
  <AlertDescription>
    Bolognese sauce cost increased 18% due to ingredient price changes.
    Approval required before use.
  </AlertDescription>
  <AlertAction onPress={handleApproval}>
    Review Changes
  </AlertAction>
</Alert>

// MEP Builder Component
<MEPBuilder
  recipes={selectedRecipes}
  multiplier={multiplier}
  onIngredientAdd={handleShoppingListAdd}
  showCosts={true}
  showNutrition={false}
/>
```

---

## Mobile-Specific Features

### Offline Capability

```typescript
// Offline recipe viewing
const useOfflineRecipes = () => {
  return useQuery({
    queryKey: ['recipes', 'offline'],
    queryFn: () => AsyncStorage.getItem('offline-recipes'),
    enabled: !isOnline,
  })
}

// Sync when online
const useSyncManager = () => {
  useEffect(() => {
    if (isOnline) {
      syncPendingChanges()
    }
  }, [isOnline])
}
```

### Voice Input Integration

```typescript
// Voice input for hands-free operation
import { Audio } from 'expo-av'

const VoiceInput = ({ onTranscript }: { onTranscript: (text: string) => void }) => {
  const [recording, setRecording] = useState<Audio.Recording>()
  
  const startRecording = async () => {
    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    )
    setRecording(recording)
  }
  
  // Process voice input for ingredient quantities, recipe names, etc.
}
```

### Camera Integration

```typescript
// Barcode scanning for ingredients
import { BarCodeScanner } from 'expo-barcode-scanner'

const BarcodeScanner = ({ onScan }: { onScan: (code: string) => void }) => {
  const [hasPermission, setHasPermission] = useState<boolean>()
  
  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    // Look up ingredient by barcode
    onScan(data)
  }
}
```

---

## Performance Optimization

### Image Optimization
- Use Expo Image with caching
- Implement lazy loading for recipe images
- Compress images for mobile viewing

### List Performance
- Use FlashList for large ingredient/recipe lists
- Implement virtualization for long lists
- Use React.memo for expensive components

### Bundle Optimization
- Code splitting by route
- Lazy load non-critical screens
- Use Hermes JavaScript engine

---

## Testing Strategy

### Component Testing
```typescript
// Example: Recipe Card component test
import { render, fireEvent } from '@testing-library/react-native'
import { RecipeCard } from '../components/RecipeCard'

describe('RecipeCard', () => {
  it('displays recipe information correctly', () => {
    const recipe = { id: '1', title: 'Bolognese', cost: 2.50 }
    const { getByText } = render(<RecipeCard recipe={recipe} />)
    
    expect(getByText('Bolognese')).toBeTruthy()
    expect(getByText('$2.50')).toBeTruthy()
  })
  
  it('calls onPress when tapped', () => {
    const onPress = jest.fn()
    const { getByTestId } = render(
      <RecipeCard recipe={recipe} onPress={onPress} />
    )
    
    fireEvent.press(getByTestId('recipe-card'))
    expect(onPress).toHaveBeenCalled()
  })
})
```

### Integration Testing
- Test complete user workflows
- Test offline/online synchronization
- Test role-based access controls

### E2E Testing
- Use Detox for end-to-end testing
- Test critical user journeys
- Test on both iOS and Android

---

## Deployment Strategy

### Development Builds
```bash
# Development build with Expo Dev Client
eas build --profile development --platform ios
eas build --profile development --platform android
```

### Production Builds
```bash
# Production build for app stores
eas build --profile production --platform ios
eas build --profile production --platform android
```

### OTA Updates
```bash
# Over-the-air updates for non-native changes
eas update --branch production --message "Recipe cost calculation fix"
```

---

## Security Considerations

### API Security
- OAuth2 token management
- Secure token storage using Expo SecureStore
- Certificate pinning for API calls

### Data Protection
- Encrypt sensitive data in AsyncStorage
- Implement biometric authentication
- Secure communication with backend

### App Security
- Code obfuscation for production builds
- Root/jailbreak detection
- Screen recording protection for sensitive data

---

## Migration from Tandoor Web

### Key Differences

| Aspect | Tandoor Web | Zintli Mobile |
|--------|-------------|---------------|
| **Target Users** | Home cooks, general public | Professional F&B staff |
| **Information Density** | Consumer-friendly, image-heavy | Data-dense, compact |
| **Navigation** | Desktop web navigation | Mobile-optimized tabs/stacks |
| **Input Methods** | Mouse/keyboard | Touch, voice, camera |
| **Offline Capability** | Limited | Full offline support |
| **Role-Based UI** | Single interface | Multiple role-specific interfaces |

### Migration Strategy
1. **Data Migration**: Use existing Tandoor data structure as base
2. **UI Redesign**: Complete reimagining for mobile professional use
3. **Feature Mapping**: Map Tandoor features to mobile equivalents
4. **User Training**: Provide migration guide for existing users

---

## Implementation Timeline

### Phase 1: Foundation (Weeks 1-2)
- Expo project setup
- Basic navigation structure
- Core UI components (shadcn-inspired)
- Authentication integration

### Phase 2: Core Features (Weeks 3-6)
- Recipe management screens
- Ingredient catalog
- Basic MEP functionality
- Shopping list management

### Phase 3: Advanced Features (Weeks 7-10)
- Production planning
- Cost tracking and alerts
- Reporting dashboards
- Offline synchronization

### Phase 4: Polish & Launch (Weeks 11-12)
- Performance optimization
- Testing and bug fixes
- App store preparation
- User documentation

This architecture provides a solid foundation for building a professional mobile application that serves the specific needs of F&B operations while maintaining the flexibility and power of the underlying system.
