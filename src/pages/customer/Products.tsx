import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { useCart } from '@/contexts/CartContext';
import { productService } from '@/services/productService';
import { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, ShoppingCart, Search, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ProductImageCarousel } from '@/components/ProductImageCarousel';
import { ProductGridSkeleton } from '@/components/ProductGridSkeleton';
import { useQuery } from '@tanstack/react-query';

const Products = () => {
  const [search, setSearch] = useState('');

  const { addItem, items, updateQuantity, totalItems } = useCart();

  const {
    data: products = [],
    isLoading: loading,
    isError,
  } = useQuery({
    queryKey: ['products', 'active'],
    queryFn: productService.listActive,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });

  useEffect(() => {
    if (isError) {
      toast.error('Failed to load products');
    }
  }, [isError]);

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  const getCartQuantity = (productId: string) => {
    const item = items.find((cartItem) => cartItem.productId === productId);
    return item?.quantity || 0;
  };

  const handleAddToCart = (product: Product) => {
    addItem(product);
    toast.success(`${product.name} added to cart`);
  };

  const handleQuantityChange = (product: Product, newQuantity: number) => {
    if (newQuantity <= 0) {
      updateQuantity(product.id, 0);
      return;
    }

    const currentQty = getCartQuantity(product.id);
    if (currentQty === 0) {
      addItem(product, newQuantity);
    } else {
      updateQuantity(product.id, newQuantity);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className={`container py-6 sm:py-8 ${totalItems > 0 ? 'pb-28 sm:pb-32' : ''}`}>
        <div className="mb-6 sm:mb-8">
          <h1 className="mb-2 text-2xl font-bold text-foreground sm:text-3xl">Products</h1>
          <p className="text-muted-foreground">
            Browse our catalog and add items to your cart
          </p>
        </div>

        <div className="relative mb-6 max-w-md sm:mb-8">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {loading ? (
          <ProductGridSkeleton />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const quantity = getCartQuantity(product.id);

              return (
                <Card
                  key={product.id}
                  className="group overflow-hidden transition-shadow hover:shadow-lg"
                >
                  <div className="relative aspect-square overflow-hidden bg-muted">
                    <ProductImageCarousel
                      imageUrls={product.imageUrls}
                      fallbackUrl={product.imageUrl}
                      alt={product.name}
                      priority={filteredProducts.indexOf(product) < 4}
                      className="h-full w-full"
                      imageClassName="transition-transform duration-300 group-hover:scale-105"
                    />
                    {quantity > 0 && (
                      <Badge className="absolute right-2 top-2 bg-accent text-accent-foreground">
                        {quantity} in cart
                      </Badge>
                    )}
                  </div>

                  <CardContent className="p-4 sm:p-5">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <h3 className="mb-1 cursor-help truncate font-semibold text-foreground">
                          {product.name}
                        </h3>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p className="text-sm">{product.description}</p>
                      </TooltipContent>
                    </Tooltip>

                    <p className="mb-4 h-10 line-clamp-2 text-sm text-muted-foreground">
                      {product.description}
                    </p>

                    {quantity === 0 ? (
                      <Button className="w-full" onClick={() => handleAddToCart(product)}>
                        <ShoppingCart className="h-4 w-4" />
                        Add to Cart
                      </Button>
                    ) : (
                      <div className="flex items-center justify-center gap-2 sm:gap-3">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleQuantityChange(product, quantity - 1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Input
                          type="number"
                          min="0"
                          value={quantity}
                          onChange={(e) =>
                            handleQuantityChange(product, parseInt(e.target.value, 10) || 0)
                          }
                          className="h-10 w-14 text-center sm:w-16"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleQuantityChange(product, quantity + 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {!loading && filteredProducts.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-muted-foreground">No products found</p>
          </div>
        )}
      </main>

      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/92 px-4 py-3 backdrop-blur-xl supports-[backdrop-filter]:bg-background/80">
          <div className="container">
            <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/95 px-4 py-3 shadow-[0_20px_45px_-28px_hsl(var(--foreground)/0.35)]">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{totalItems} item{totalItems > 1 ? 's' : ''} in cart</p>
                <p className="text-xs text-muted-foreground">Review your selected products before checkout</p>
              </div>
              <Link to="/cart" className="shrink-0">
                <Button className="rounded-full px-5">
                  Proceed to Cart
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
