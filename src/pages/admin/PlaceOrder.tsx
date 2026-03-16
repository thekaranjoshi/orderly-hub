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
import { DialogHeader, Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ADDRESS_REQUIRED } from '@/lib/appConfig';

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
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    addressText: '',
  });

  /* ---------- LOAD INITIAL DATA ---------- */
  useEffect(() => {
    customerService.listCustomers().then(setCustomers);
    productService.listAll().then(data => {
    setProducts(data.filter(p => p.isActive));
  });
  }, []);

  /* ---------- LOAD ADDRESSES WHEN CUSTOMER CHANGES ---------- */
  useEffect(() => {
    if (!selectedCustomer || !ADDRESS_REQUIRED) return;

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
    const normalizedQuantity = Math.floor(quantity);

    if (normalizedQuantity <= 0) {
      setCart(prev => prev.filter(i => i.productId !== productId));
    } else {
      setCart(prev =>
        prev.map(i => (i.productId === productId ? { ...i, quantity: normalizedQuantity } : i))
      );
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(i => i.productId !== productId));
  };

  /* ---------- SUBMIT ORDER ---------- */
  const handleSubmit = async () => {
    if (!selectedCustomer || cart.length === 0 || (ADDRESS_REQUIRED && !selectedAddress)) {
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

  const handleAddCustomer = async () => {
    const name = newCustomer.name.trim();
    const phone = newCustomer.phone.trim();
    const addressText = newCustomer.addressText.trim();

    if (!name || !phone || (ADDRESS_REQUIRED && !addressText)) {
      toast.error(ADDRESS_REQUIRED ? 'Please enter name, phone, and address' : 'Please enter name and phone');
      return;
    }

    try {
      const createdCustomer = await customerService.createCustomer({ name, phone });
      if (ADDRESS_REQUIRED) {
        await addressService.create({
          userId: createdCustomer.id,
          label: 'Primary',
          addressText,
          isDefault: true,
        });
      }

      const updatedCustomers = await customerService.listCustomers();
      const createdAddresses = ADDRESS_REQUIRED
        ? await addressService.listByUser(createdCustomer.id)
        : [];

      setCustomers(updatedCustomers);
      setSelectedCustomer(createdCustomer.id);
      setAddresses(createdAddresses);
      setSelectedAddress(createdAddresses[0]?.id || '');
      setNewCustomer({ name: '', phone: '', addressText: '' });
      setShowAddCustomer(false);
      toast.success('Customer added successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to add customer');
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold sm:text-3xl">Place Order</h1>
          <p className="text-muted-foreground">
            Create an order on behalf of a customer
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
          {/* LEFT SIDE */}
          <div className="lg:col-span-2 space-y-6">
            {/* CUSTOMER */}
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" /> Customer Selection
                </CardTitle>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddCustomer(true)}
                >
                  <Plus className="h-4 w-4" />
                  Add Customer
                </Button>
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

                {ADDRESS_REQUIRED && selectedCustomer && (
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
              <CardContent className="grid gap-4 sm:grid-cols-2">
                {products.map(p => {
                  const item = cart.find(i => i.productId === p.id);
                  return (
                    <div key={p.id} className="flex gap-3 rounded-lg border p-3">
                      <img src={p.imageUrl} className="w-16 h-16 object-cover rounded" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{p.name}</p>
                        {item ? (
                          <div className="mt-2 flex items-center gap-2">
                            <Button size="icon" variant="outline" onClick={() => updateQuantity(p.id, item.quantity - 1)}>
                              <Minus className="h-3 w-3" />
                            </Button>
                            <Input
                              type="number"
                              min={1}
                              className="h-9 w-16 text-center"
                              value={item.quantity}
                              onChange={(e) => {
                                const nextQuantity = Number(e.target.value);
                                if (!Number.isNaN(nextQuantity)) {
                                  updateQuantity(p.id, nextQuantity);
                                }
                              }}
                            />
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
            <Card className="lg:sticky lg:top-24">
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
                  disabled={isSubmitting || !cart.length || !selectedCustomer || (ADDRESS_REQUIRED && !selectedAddress)}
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
      <Dialog open={showAddCustomer} onOpenChange={setShowAddCustomer}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Customer</DialogTitle>
          </DialogHeader>

          <Input
            placeholder="Customer Name"
            value={newCustomer.name}
            onChange={(e) =>
              setNewCustomer({ ...newCustomer, name: e.target.value })
            }
          />

          <Input
            placeholder="Phone Number"
            value={newCustomer.phone}
            onChange={(e) =>
              setNewCustomer({ ...newCustomer, phone: e.target.value })
            }
          />

          {ADDRESS_REQUIRED && (
            <Input
              placeholder="Address"
              value={newCustomer.addressText}
              onChange={(e) =>
                setNewCustomer({ ...newCustomer, addressText: e.target.value })
              }
            />
          )}

          <Button
            onClick={handleAddCustomer}
          >
            Save
          </Button>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminPlaceOrder;
