import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { Package, ShoppingCart, User, LogOut, LayoutDashboard, Menu, ClipboardList, Box } from 'lucide-react';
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

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="container flex h-16 items-center justify-between gap-3">
        <Link to={getDashboardLink()} className="flex items-center gap-2 font-semibold text-lg text-foreground hover:text-primary transition-colors">
          <Package className="h-6 w-6 text-accent" />
          <span>OrderFlow</span>
        </Link>

        <nav className="hidden items-center gap-2 sm:flex md:gap-4">
          {isAuthenticated && user ? (
            <>
              {user.role === 'customer' && (
                <>
                  <Link to="/products">
                    <Button variant="ghost" size="sm">
                      <Box className="h-4 w-4" />
                      Products
                    </Button>
                  </Link>
                  <Link to="/orders">
                    <Button variant="ghost" size="sm">
                      <ClipboardList className="h-4 w-4" />
                      My Orders
                    </Button>
                  </Link>
                  <Link to="/cart" className="relative">
                    <Button variant="ghost" size="icon">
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
                  <Button variant="outline" size="sm" className="gap-2">
                    <User className="h-4 w-4" />
                    {user.name}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to={getDashboardLink()} className="cursor-pointer">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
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
              <Button variant="ghost" size="icon">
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
                          <Button variant="ghost" className="w-full justify-start">
                            <Box className="mr-2 h-4 w-4" />
                            Products
                          </Button>
                        </Link>
                        <Link to="/orders" className="block">
                          <Button variant="ghost" className="w-full justify-start">
                            <ClipboardList className="mr-2 h-4 w-4" />
                            My Orders
                          </Button>
                        </Link>
                        <Link to="/profile" className="block">
                          <Button variant="ghost" className="w-full justify-start">
                            <User className="mr-2 h-4 w-4" />
                            Profile
                          </Button>
                        </Link>
                      </>
                    )}
                    <Link to={getDashboardLink()} className="block">
                      <Button variant="ghost" className="w-full justify-start">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        Dashboard
                      </Button>
                    </Link>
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
