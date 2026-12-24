import { Suspense, lazy, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/appConfig";

const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/auth/Login"));
const Signup = lazy(() => import("./pages/auth/Signup"));
const Products = lazy(() => import("./pages/customer/Products"));
const Cart = lazy(() => import("./pages/customer/Cart"));
const Checkout = lazy(() => import("./pages/customer/Checkout"));
const CustomerOrders = lazy(() => import("./pages/customer/Orders"));
const Profile = lazy(() => import("./pages/customer/Profile"));
const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminProducts = lazy(() => import("./pages/admin/Products"));
const AdminOrders = lazy(() => import("./pages/admin/Orders"));
const AdminCustomers = lazy(() => import("./pages/admin/Customers"));
const AdminPlaceOrder = lazy(() => import("./pages/admin/PlaceOrder"));
const EmployeeOrders = lazy(() => import("./pages/employee/Orders"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 60_000,
    },
  },
});

const RouteLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-background px-4">
    <div className="text-center">
      <p className="text-lg font-medium text-foreground">Loading...</p>
      <p className="mt-2 text-sm text-muted-foreground">Preparing your dashboard</p>
    </div>
  </div>
);

const MetaManager = () => {
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    const titles: Record<string, string> = {
      "/": APP_NAME,
      "/login": `Login | ${APP_NAME}`,
      "/signup": `Sign Up | ${APP_NAME}`,
      "/products": `Products | ${APP_NAME}`,
      "/cart": `Cart | ${APP_NAME}`,
      "/checkout": `Checkout | ${APP_NAME}`,
      "/orders": user?.role === "customer" ? `My Orders | ${APP_NAME}` : `Orders | ${APP_NAME}`,
      "/profile": `Profile | ${APP_NAME}`,
      "/admin": `Admin Dashboard | ${APP_NAME}`,
      "/admin/products": `Admin Products | ${APP_NAME}`,
      "/admin/orders": `Admin Orders | ${APP_NAME}`,
      "/admin/customers": `Admin Customers | ${APP_NAME}`,
      "/admin/place-order": `Place Order | ${APP_NAME}`,
      "/employee": `Employee Orders | ${APP_NAME}`,
    };

    document.title = titles[location.pathname] ?? `Page Not Found | ${APP_NAME}`;

    const descriptionMeta = document.querySelector('meta[name="description"]');
    if (descriptionMeta) {
      descriptionMeta.setAttribute("content", APP_DESCRIPTION);
    }
  }, [location.pathname, user?.role]);

  return null;
};

// Protected Route wrapper
const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <RouteLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin" replace />;
      case 'employee':
        return <Navigate to="/employee" replace />;
      default:
        return <Navigate to="/products" replace />;
    }
  }
  
  return <>{children}</>;
};

const AppRoutes = () => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <RouteLoader />;
  }

  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={isAuthenticated ? (
          <Navigate to={user?.role === 'admin' ? '/admin' : user?.role === 'employee' ? '/employee' : '/products'} replace />
        ) : (
          <Landing />
        )} />
        <Route path="/login" element={isAuthenticated ? (
          <Navigate to={user?.role === 'admin' ? '/admin' : user?.role === 'employee' ? '/employee' : '/products'} replace />
        ) : (
          <Login />
        )} />
        <Route path="/signup" element={isAuthenticated ? (
          <Navigate to="/products" replace />
        ) : (
          <Signup />
        )} />

        {/* Customer Routes */}
        <Route path="/products" element={
          <ProtectedRoute allowedRoles={['customer']}>
            <Products />
          </ProtectedRoute>
        } />
        <Route path="/cart" element={
          <ProtectedRoute allowedRoles={['customer']}>
            <Cart />
          </ProtectedRoute>
        } />
        <Route path="/checkout" element={
          <ProtectedRoute allowedRoles={['customer']}>
            <Checkout />
          </ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute allowedRoles={['customer']}>
            <CustomerOrders />
          </ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute allowedRoles={['customer']}>
            <Profile />
          </ProtectedRoute>
        } />

        {/* Admin Routes */}
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/admin/products" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminProducts />
          </ProtectedRoute>
        } />
        <Route path="/admin/orders" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminOrders />
          </ProtectedRoute>
        } />
        <Route path="/admin/customers" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminCustomers />
          </ProtectedRoute>
        } />
        <Route path="/admin/place-order" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminPlaceOrder />
          </ProtectedRoute>
        } />

        {/* Employee Routes */}
        <Route path="/employee" element={
          <ProtectedRoute allowedRoles={['employee']}>
            <EmployeeOrders />
          </ProtectedRoute>
        } />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <CartProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          {/* Page changes apply immediately, so state updates made just before navigating (clearing
              the cart, logging out) can't redirect somewhere else first. */}
          <BrowserRouter useTransitions={false}>
            <MetaManager />
            <AppRoutes />
          </BrowserRouter>
        </TooltipProvider>
      </CartProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
