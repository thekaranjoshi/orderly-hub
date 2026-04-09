import { ReactNode, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { APP_NAME } from '@/lib/appConfig';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Package,
  Users,
  LayoutDashboard,
  LogOut,
  ClipboardList,
  UserPlus,
  Menu,
} from 'lucide-react';

interface DashboardLayoutProps {
  children: ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
}

export const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const adminNavItems: NavItem[] = [
    { label: 'Dashboard', href: '/admin', icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: 'Products', href: '/admin/products', icon: <Package className="h-5 w-5" /> },
    { label: 'Orders', href: '/admin/orders', icon: <ClipboardList className="h-5 w-5" /> },
    { label: 'Customers', href: '/admin/customers', icon: <Users className="h-5 w-5" /> },
    { label: 'Place Order', href: '/admin/place-order', icon: <UserPlus className="h-5 w-5" /> },
  ];

  const employeeNavItems: NavItem[] = [
    { label: 'Orders', href: '/employee', icon: <ClipboardList className="h-5 w-5" /> },
  ];

  const navItems = user?.role === 'admin' ? adminNavItems : employeeNavItems;

  const mobileNav = (
    <nav className="mt-8 space-y-2">
      {navItems.map((item) => (
        <Link
          key={item.href}
          to={item.href}
          className={cn(
            'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors',
            location.pathname === item.href
              ? 'bg-primary text-primary-foreground shadow-[0_16px_30px_-22px_hsl(var(--primary))]'
              : 'text-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          {item.icon}
          {item.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
        <div className="p-6 border-b border-sidebar-border">
          <Link to="/" className="flex items-center gap-2 font-semibold text-lg">
            <Package className="h-6 w-6 text-sidebar-primary" />
            <span>{APP_NAME}</span>
          </Link>
          <p className="mt-1 text-xs text-sidebar-foreground/78 capitalize">{user?.role} Panel</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors',
                location.pathname === item.href
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-[0_14px_28px_-22px_hsl(var(--sidebar-primary))] ring-1 ring-white/12'
                  : 'text-sidebar-foreground/90 hover:bg-white/12 hover:text-sidebar-foreground'
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-sm font-medium">
              {user?.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-sidebar-foreground/75 capitalize">{user?.role}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground/90 hover:bg-white/12 hover:text-sidebar-foreground"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/88 backdrop-blur-xl supports-[backdrop-filter]:bg-background/72 md:hidden">
          <div className="flex h-16 items-center justify-between gap-3 px-4">
            <Link to="/" className="flex min-w-0 items-center gap-3 font-semibold text-foreground transition-colors hover:text-primary">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-primary shadow-[0_16px_30px_-18px_hsl(var(--primary))]">
                <Package className="h-5 w-5 text-primary-foreground" />
              </span>
              <div className="min-w-0">
                <span className="block truncate text-base">{APP_NAME}</span>
                <span className="block text-xs font-normal text-muted-foreground capitalize">
                  {user?.role} panel
                </span>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon" className="shrink-0 rounded-xl">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[85vw] max-w-sm px-5">
                  <SheetHeader>
                    <SheetTitle>{user?.name || APP_NAME}</SheetTitle>
                    <SheetDescription className="capitalize">
                      {user?.role} panel
                    </SheetDescription>
                  </SheetHeader>
                  <div className="mt-8 rounded-2xl border border-border/80 bg-card/90 p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground">
                        {user?.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{user?.name}</p>
                        <p className="text-xs capitalize text-muted-foreground">{user?.role} account</p>
                      </div>
                    </div>
                  </div>
                  {mobileNav}
                  <Button
                    variant="outline"
                    className="mt-6 w-full justify-start border-destructive/25 text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </Button>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-background pb-6">
          {children}
        </main>
      </div>
    </div>
  );
};
