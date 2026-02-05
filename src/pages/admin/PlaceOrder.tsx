import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { customerService } from '@/services/customerService';
import { addressService } from '@/services/addressService';
import { productService } from '@/services/productService';
import { orderService } from '@/services/orderService';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, Trash2, ShoppingCart, User, MapPin, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface CartItem {
  productId: string;
  quantity: number;
}

const AdminPlaceOrder = () => {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);

  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedAddress, setSelectedAddress] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /* ---------- LOAD INITIAL DATA ---------- */
  useEffect(() => {
    customerService.listCustomers().then(setCustomers);
    productService.listAll().then(setProducts);
  }, []);

  /* ---------- LOAD ADDRESSES WHEN CUSTOMER CHANGES ---------- */
  useEffect(() => {
    if (!selectedCustomer) return;

    addressService.listByUser(selectedCustomer).then(setAddresses);
    setSelectedAddress('');
  }, [selectedCustomer]);

  /* ---------- CART HANDLERS ---------- */
  const addToCart = (productId: string) => {
    setCart(prev => {
      const existing = prev.find(i => i.productId === productId);
      if (existing) {
        return prev.map(i =>
          i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart(prev => prev.filter(i => i.productId !== productId));
    } else {
      setCart(prev =>
        prev.map(i => (i.productId === productId ? { ...i, quantity } : i))
      );
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(i => i.productId !== productId));
  };

  /* ---------- SUBMIT ORDER ---------- */
  const handleSubmit = async () => {
    if (!selectedCustomer || !selectedAddress || cart.length === 0) {
      toast.error('Please complete all steps');
      return;
    }

    setIsSubmitting(true);
    try {
      await orderService.create({
        userId: selectedCustomer,
        addressId: selectedAddress,
        items: cart.map(i => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
      });

      toast.success('Order placed successfully!');
      navigate('/admin/orders');
    } catch (err) {
      console.error(err);
      toast.error('Failed to place order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Place Order</h1>
          <p className="text-muted-foreground">
            Create an order on behalf of a customer
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* LEFT SIDE */}
          <div className="lg:col-span-2 space-y-6">
            {/* CUSTOMER */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" /> Customer Selection
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Label>Select Customer</Label>
                <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map(c => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedCustomer && (
                  <>
                    <Label className="flex items-center gap-2 mt-4">
                      <MapPin className="h-4 w-4" /> Delivery Address
                    </Label>
                    <Select value={selectedAddress} onValueChange={setSelectedAddress}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose address" />
                      </SelectTrigger>
                      <SelectContent>
                        {addresses.map(a => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.label}: {a.addressText}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </>
                )}
              </CardContent>
            </Card>

            {/* PRODUCTS */}
            <Card>
              <CardHeader>
                <CardTitle>Select Products</CardTitle>
              </CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-4">
                {products.map(p => {
                  const item = cart.find(i => i.productId === p.id);
                  return (
                    <div key={p.id} className="flex gap-3 p-3 border rounded-lg">
                      <img src={p.imageUrl} className="w-16 h-16 object-cover rounded" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{p.name}</p>
                        {item ? (
                          <div className="flex items-center gap-2 mt-2">
                            <Button size="icon" variant="outline" onClick={() => updateQuantity(p.id, item.quantity - 1)}>
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span>{item.quantity}</span>
                            <Button size="icon" variant="outline" onClick={() => updateQuantity(p.id, item.quantity + 1)}>
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button size="sm" variant="outline" className="mt-2" onClick={() => addToCart(p.id)}>
                            <Plus className="h-3 w-3" /> Add
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT SIDE */}
          <div>
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" /> Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cart.map(i => {
                  const p = products.find(x => x.id === i.productId);
                  return (
                    <div key={i.productId} className="flex gap-3">
                      <img src={p?.imageUrl} className="w-12 h-12 rounded object-cover" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{p?.name}</p>
                        <p className="text-xs">Qty: {i.quantity}</p>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => removeFromCart(i.productId)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  );
                })}

                <div className="flex justify-between font-medium pt-4 border-t">
                  <span>Total Items</span>
                  <Badge>{totalItems}</Badge>
                </div>

                <Button
                  size="lg"
                  className="w-full"
                  disabled={isSubmitting || !cart.length || !selectedCustomer || !selectedAddress}
                  onClick={handleSubmit}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Placing Order...
                    </>
                  ) : (
                    'Place Order'
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminPlaceOrder;
