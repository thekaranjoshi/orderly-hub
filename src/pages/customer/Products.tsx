import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { useCart } from '@/contexts/CartContext';
import { productService } from '@/services/productService';
import { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, ShoppingCart, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const Products = () => {
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const { addItem, items, updateQuantity } = useCart();

  // 🔹 Load products from Supabase
  useEffect(() => {
    productService
      .listActive()
      .then(setProducts)
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
  }, []);

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const getCartQuantity = (productId: string) => {
    const item = items.find(i => i.productId === productId);
    return item?.quantity || 0;
  };

  const handleAddToCart = (product: Product) => {
    addItem(product);
    toast.success(`${product.name} added to cart`);
  };

  const handleQuantityChange = (product: Product, newQuantity: number) => {
    if (newQuantity <= 0) {
      updateQuantity(product.id, 0);
    } else {
      const currentQty = getCartQuantity(product.id);
      if (currentQty === 0) {
        addItem(product, newQuantity);
      } else {
        updateQuantity(product.id, newQuantity);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container py-6 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl mb-2">Products</h1>
          <p className="text-muted-foreground">
            Browse our catalog and add items to your cart
          </p>
        </div>

        <div className="relative mb-6 max-w-md sm:mb-8">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* 🔹 Loading state */}
        {loading && (
          <p className="text-muted-foreground mb-6">
            Loading products...
          </p>
        )}

        {/* 🔹 Products grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => {
            const quantity = getCartQuantity(product.id);

            return (
              <Card
                key={product.id}
                className="group overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="aspect-square relative overflow-hidden bg-muted">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {quantity > 0 && (
                    <Badge className="absolute top-2 right-2 bg-accent text-accent-foreground">
                      {quantity} in cart
                    </Badge>
                  )}
                </div>

                <CardContent className="p-4 sm:p-5">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <h3 className="font-semibold text-foreground mb-1 truncate cursor-help">
                        {product.name}
                      </h3>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p className="text-sm">{product.description}</p>
                    </TooltipContent>
                  </Tooltip>

                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4 h-10">
                    {product.description}
                  </p>

                  {quantity === 0 ? (
                    <Button
                      className="w-full"
                      onClick={() => handleAddToCart(product)}
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Add to Cart
                    </Button>
                  ) : (
                    <div className="flex items-center justify-center gap-2 sm:gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          handleQuantityChange(product, quantity - 1)
                        }
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <Input
                        type="number"
                        min="0"
                        value={quantity}
                        onChange={(e) =>
                          handleQuantityChange(
                            product,
                            parseInt(e.target.value) || 0
                          )
                        }
                        className="h-10 w-14 text-center sm:w-16"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          handleQuantityChange(product, quantity + 1)
                        }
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

        {/* 🔹 Empty state */}
        {!loading && filteredProducts.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No products found</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Products;
