import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import { LocationProvider } from "./contexts/LocationContext";
import Layout from "./components/Layout";
import PublicLayout from "./components/PublicLayout";
import LoginPage from "./pages/LoginPage";
import RegistrationPage from "./pages/RegistrationPage";
import DashboardPage from "./pages/DashboardPage";
import UsersListPage from "./pages/UsersListPage";
import UserDetailPage from "./pages/UserDetailPage";
import CreateUserPage from "./pages/CreateUserPage";
import IngredientsListPage from "./pages/IngredientsListPage";
import IngredientDetailPage from "./pages/IngredientDetailPage";
import CreateIngredientPage from "./pages/CreateIngredientPage";
import ShoppingListListPage from "./pages/ShoppingListListPage";
import ShoppingListDetailPage from "./pages/ShoppingListDetailPage";
import CreateShoppingListPage from "./pages/CreateShoppingListPage";
import RecipesListPage from "./pages/RecipesListPage";
import RecipeDetailPage from "./pages/RecipeDetailPage";
import CreateRecipePage from "./pages/CreateRecipePage";
import EditRecipePage from "./pages/EditRecipePage";
import SuppliersListPage from "./pages/SuppliersListPage";
import SupplierDetailPage from "./pages/SupplierDetailPage";
import CreateSupplierPage from "./pages/CreateSupplierPage";
import EditSupplierPage from "./pages/EditSupplierPage";
import OrdersListPage from "./pages/OrdersListPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import CreateOrderPage from "./pages/CreateOrderPage";
import EditOrderPage from "./pages/EditOrderPage";
import ReportsPage from "./pages/ReportsPage";
import SettingsPage from "./pages/SettingsPage";
import AdminPage from "./pages/AdminPage";
import OrganizationsSitesPage from "./pages/OrganizationsSitesPage";
import LocationsListPage from "./pages/LocationsListPage";
import CreateLocationPage from "./pages/CreateLocationPage";
import EditLocationPage from "./pages/EditLocationPage";
import LocationDetailPage from "./pages/LocationDetailPage";
import HomePage from "./pages/HomePage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsConditionsPage from "./pages/TermsConditionsPage";
import ContactPage from "./pages/ContactPage";
import DeleteAccountPage from "./pages/DeleteAccountPage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-6 text-center text-muted-foreground">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsConditionsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/delete-account" element={<DeleteAccountPage />} />
      </Route>

      {/* Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegistrationPage />} />

      {/* Protected Admin Routes */}
      <Route
        element={
          <ProtectedRoute>
            <LocationProvider>
              <Layout />
            </LocationProvider>
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/users" element={<UsersListPage />} />
        <Route path="/users/new" element={<CreateUserPage />} />
        <Route path="/users/:id" element={<UserDetailPage />} />
        <Route path="/ingredients" element={<IngredientsListPage />} />
        <Route path="/ingredients/new" element={<CreateIngredientPage />} />
        <Route path="/ingredients/:id" element={<IngredientDetailPage />} />
        <Route path="/shopping" element={<ShoppingListListPage />} />
        <Route path="/shopping/new" element={<CreateShoppingListPage />} />
        <Route path="/shopping/:id" element={<ShoppingListDetailPage />} />
        <Route path="/recipes" element={<RecipesListPage />} />
        <Route path="/recipes/new" element={<CreateRecipePage />} />
        <Route path="/recipes/:id" element={<RecipeDetailPage />} />
        <Route path="/recipes/:id/edit" element={<EditRecipePage />} />
        <Route path="/suppliers" element={<SuppliersListPage />} />
        <Route path="/suppliers/new" element={<CreateSupplierPage />} />
        <Route path="/suppliers/:id" element={<SupplierDetailPage />} />
        <Route path="/suppliers/:id/edit" element={<EditSupplierPage />} />
        <Route path="/orders" element={<OrdersListPage />} />
        <Route path="/orders/new" element={<CreateOrderPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        <Route path="/orders/:id/edit" element={<EditOrderPage />} />
        <Route path="/locations" element={<LocationsListPage />} />
        <Route path="/locations/new" element={<CreateLocationPage />} />
        <Route path="/locations/:id" element={<LocationDetailPage />} />
        <Route path="/locations/:id/edit" element={<EditLocationPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/organizations-sites" element={<OrganizationsSitesPage />} />
      </Route>

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
