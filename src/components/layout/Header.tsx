import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { Package, ShoppingCart, User, LogOut, LayoutDashboard, Menu, ClipboardList, Box } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

export const Header = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getDashboardLink = () => {
    if (!user) return '/';
    switch (user.role) {
      case 'admin': return '/admin';
      case 'employee': return '/employee';
      case 'customer': return '/products';
      default: return '/';
    }
  };

  const isCustomerRouteActive = (href: string) => location.pathname === href;

  const customerNavButtonClass = (href: string) => cn(
    'relative h-10 rounded-full px-4 text-sm font-medium transition-all duration-200',
    'hover:-translate-y-0.5 hover:bg-primary/8 hover:text-primary',
    isCustomerRouteActive(href)
      ? 'bg-primary text-primary-foreground shadow-[0_10px_24px_-14px_hsl(var(--primary))] hover:bg-primary/90 hover:text-primary-foreground'
      : 'text-muted-foreground'
  );

  const mobileCustomerNavClass = (href: string) => cn(
    'w-full justify-start rounded-xl px-4 py-3 text-sm transition-all duration-200',
    isCustomerRouteActive(href)
      ? 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground'
      : 'text-foreground hover:bg-muted hover:text-primary'
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/88 backdrop-blur-xl supports-[backdrop-filter]:bg-background/72">
      <div className="container flex h-16 items-center justify-between gap-3">
        <Link to={getDashboardLink()} className="flex items-center gap-3 font-semibold text-lg text-foreground transition-colors hover:text-primary">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-accent shadow-[0_16px_30px_-18px_hsl(var(--accent))]">
            <Package className="h-5 w-5 text-accent-foreground" />
          </span>
          <span>OrderFlow</span>
        </Link>

        <nav className="hidden items-center gap-2 sm:flex md:gap-4">
          {isAuthenticated && user ? (
            <>
              {user.role === 'customer' && (
                <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card/90 p-1 shadow-sm">
                  <Link to="/products">
                    <Button variant="ghost" size="sm" className={customerNavButtonClass('/products')}>
                      <Box className="h-4 w-4" />
                      Products
                    </Button>
                  </Link>
                  <Link to="/orders">
                    <Button variant="ghost" size="sm" className={customerNavButtonClass('/orders')}>
                      <ClipboardList className="h-4 w-4" />
                      My Orders
                    </Button>
                  </Link>
                </div>
              )}

              {user.role === 'customer' && (
                <>
                  <Link to="/cart" className="relative">
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        'rounded-full border border-transparent transition-all duration-200 hover:-translate-y-0.5',
                        location.pathname === '/cart'
                          ? 'border-accent/20 bg-accent text-accent-foreground shadow-[0_12px_24px_-18px_hsl(var(--accent))] hover:bg-accent/90'
                          : 'hover:border-accent/20 hover:bg-accent/10 hover:text-accent'
                      )}
                    >
                      <ShoppingCart className="h-5 w-5" />
                      {totalItems > 0 && (
                        <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-accent text-accent-foreground text-xs flex items-center justify-center font-medium">
                          {totalItems}
                        </span>
                      )}
                    </Button>
                  </Link>
                </>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 rounded-full border-border/80 bg-card/90 shadow-sm hover:bg-muted/70">
                    <User className="h-4 w-4" />
                    {user.name}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {user.role !== 'customer' && (
                    <DropdownMenuItem asChild>
                      <Link to={getDashboardLink()} className="cursor-pointer">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        Dashboard
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {user.role === 'customer' && (
                    <DropdownMenuItem asChild>
                      <Link to="/profile" className="cursor-pointer">
                        <User className="mr-2 h-4 w-4" />
                        Profile
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Link to="/login">
              <Button variant="hero" size="sm">Login</Button>
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2 sm:hidden">
          {isAuthenticated && user?.role === 'customer' && (
            <Link to="/cart" className="relative">
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  'rounded-full border border-transparent transition-all duration-200',
                  location.pathname === '/cart'
                    ? 'border-accent/20 bg-accent text-accent-foreground hover:bg-accent/90'
                    : 'hover:border-accent/20 hover:bg-accent/10 hover:text-accent'
                )}
              >
                <ShoppingCart className="h-5 w-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 min-w-5 rounded-full bg-accent px-1 text-accent-foreground text-xs flex items-center justify-center font-medium">
                    {totalItems}
                  </span>
                )}
              </Button>
            </Link>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-sm px-5">
              <SheetHeader>
                <SheetTitle>{isAuthenticated && user ? user.name : 'OrderFlow'}</SheetTitle>
                <SheetDescription>
                  {isAuthenticated && user ? `${user.role} account` : 'Navigation'}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-8 space-y-3">
                {isAuthenticated && user ? (
                  <>
                    {user.role === 'customer' && (
                      <>
                        <Link to="/products" className="block">
                          <Button variant="ghost" className={mobileCustomerNavClass('/products')}>
                            <Box className="mr-2 h-4 w-4" />
                            Products
                          </Button>
                        </Link>
                        <Link to="/orders" className="block">
                          <Button variant="ghost" className={mobileCustomerNavClass('/orders')}>
                            <ClipboardList className="mr-2 h-4 w-4" />
                            My Orders
                          </Button>
                        </Link>
                        <Link to="/profile" className="block">
                          <Button variant="ghost" className={mobileCustomerNavClass('/profile')}>
                            <User className="mr-2 h-4 w-4" />
                            Profile
                          </Button>
                        </Link>
                      </>
                    )}
                    {user.role !== 'customer' && (
                      <Link to={getDashboardLink()} className="block">
                        <Button variant="ghost" className="w-full justify-start">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          Dashboard
                        </Button>
                      </Link>
                    )}
                    <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive" onClick={handleLogout}>
                      <LogOut className="mr-2 h-4 w-4" />
                      Logout
                    </Button>
                  </>
                ) : (
                  <Link to="/login" className="block">
                    <Button variant="hero" className="w-full">Login</Button>
                  </Link>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};
