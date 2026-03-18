import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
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
    <nav className="mt-6 space-y-2">
      {navItems.map((item) => (
        <Link
          key={item.href}
          to={item.href}
          className={cn(
            'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
            location.pathname === item.href
              ? 'bg-sidebar-accent text-sidebar-primary'
              : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground'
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
            <span>OrderFlow</span>
          </Link>
          <p className="text-xs text-sidebar-foreground/70 mt-1 capitalize">{user?.role} Panel</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors',
                location.pathname === item.href
                  ? 'bg-sidebar-accent text-sidebar-primary'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground'
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="h-8 w-8 rounded-full bg-sidebar-accent flex items-center justify-center text-sm font-medium">
              {user?.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="md:hidden sticky top-0 z-50 w-full border-b border-border bg-sidebar text-sidebar-foreground">
          <div className="flex h-14 items-center justify-between px-4">
            <Link to="/" className="flex items-center gap-2 font-semibold">
              <Package className="h-5 w-5 text-sidebar-primary" />
              <span>OrderFlow</span>
            </Link>
            <div className="flex items-center gap-2">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[85vw] max-w-sm bg-sidebar text-sidebar-foreground border-sidebar-border">
                  <SheetHeader>
                    <SheetTitle className="text-sidebar-foreground">Navigation</SheetTitle>
                    <SheetDescription className="text-sidebar-foreground/70">
                      {user?.role} panel
                    </SheetDescription>
                  </SheetHeader>
                  {mobileNav}
                </SheetContent>
              </Sheet>
              <Button variant="ghost" size="icon" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <nav className="flex overflow-x-auto px-4 pb-2 gap-1 scrollbar-none">
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors',
                  location.pathname === item.href
                    ? 'bg-sidebar-accent text-sidebar-primary'
                    : 'text-sidebar-foreground/80'
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
};
