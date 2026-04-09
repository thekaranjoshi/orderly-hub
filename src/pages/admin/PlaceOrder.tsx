import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { customerService } from '@/services/customerService';
import { addressService } from '@/services/addressService';
import { productService } from '@/services/productService';
import { orderService } from '@/services/orderService';
import { Address, CustomerSummary, Product } from '@/types';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, Trash2, ShoppingCart, User, MapPin, Loader2, Search, Check, ChevronsUpDown } from 'lucide-react';
import { toast } from 'sonner';
import { DialogHeader, Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ADDRESS_REQUIRED } from '@/lib/appConfig';
import { ProductImage } from '@/components/ProductImage';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface CartItem {
  productId: string;
  quantity: number;
}

const PAGE_SIZE = 10;

const AdminPlaceOrder = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedCustomerLabel, setSelectedCustomerLabel] = useState('');
  const [selectedAddress, setSelectedAddress] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerOptions, setCustomerOptions] = useState<CustomerSummary[]>([]);
  const [customerOffset, setCustomerOffset] = useState(0);
  const [customerHasMore, setCustomerHasMore] = useState(true);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    addressText: '',
  });

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const productData = await productService.listAll();
        setProducts(productData.filter((product) => product.isActive));
      } catch (error) {
        console.error(error);
        toast.error('Failed to load data');
      }
    };

    void loadInitialData();
  }, []);

  useEffect(() => {
    if (!selectedCustomer || !ADDRESS_REQUIRED) return;

    addressService.listByUser(selectedCustomer)
      .then(setAddresses)
      .catch(() => toast.error('Failed to load addresses'));
    setSelectedAddress('');
  }, [selectedCustomer]);

  const loadCustomers = useCallback(async (options?: { reset?: boolean; search?: string }) => {
    const reset = options?.reset ?? false;
    const search = options?.search ?? customerSearch;
    const nextOffset = reset ? 0 : customerOffset;

    if (loadingCustomers || (!reset && !customerHasMore)) {
      return;
    }

    setLoadingCustomers(true);

    try {
      const response = await customerService.listCustomersPage({
        limit: PAGE_SIZE,
        offset: nextOffset,
        search,
      });

      setCustomerOptions((prev) => {
        if (reset) {
          return response.data;
        }

        const existingIds = new Set(prev.map((customer) => customer.id));
        return [...prev, ...response.data.filter((customer) => !existingIds.has(customer.id))];
      });
      setCustomerOffset(nextOffset + response.data.length);
      setCustomerHasMore(nextOffset + response.data.length < response.count);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load customers');
    } finally {
      setLoadingCustomers(false);
    }
  }, [customerHasMore, customerOffset, customerSearch, loadingCustomers]);

  useEffect(() => {
    if (!customerPickerOpen) {
      return;
    }

    void loadCustomers({ reset: true, search: customerSearch });
  }, [customerPickerOpen, customerSearch, loadCustomers]);

  const filteredProducts = useMemo(
    () => products.filter((product) =>
      product.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      product.description.toLowerCase().includes(productSearch.toLowerCase())
    ),
    [productSearch, products]
  );

  const addToCart = (productId: string) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    const normalizedQuantity = Math.floor(quantity);

    if (normalizedQuantity <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }

    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, quantity: normalizedQuantity } : item))
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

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
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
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

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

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

      setSelectedCustomer(createdCustomer.id);
      setSelectedCustomerLabel(`${createdCustomer.name} (${createdCustomer.phone})`);
      setCustomerOptions((prev) => [createdCustomer, ...prev.filter((customer) => customer.id !== createdCustomer.id)]);
      setNewCustomer({ name: '', phone: '', addressText: '' });
      setShowAddCustomer(false);
      toast.success('Customer added successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to add customer');
    }
  };

  const handleCustomerScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    const distanceFromBottom = target.scrollHeight - target.scrollTop - target.clientHeight;

    if (distanceFromBottom < 40) {
      void loadCustomers();
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold sm:text-3xl">Place Order</h1>
          <p className="text-muted-foreground">Create an order on behalf of a customer</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
          <div className="space-y-6 lg:col-span-2">
            <Card className="border-border/80 shadow-sm">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Customer Selection
                </CardTitle>

                <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => setShowAddCustomer(true)}>
                  <Plus className="h-4 w-4" />
                  Add Customer
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <Label>Select Customer</Label>
                <Popover open={customerPickerOpen} onOpenChange={setCustomerPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={customerPickerOpen}
                      className="w-full justify-between font-normal"
                    >
                      <span className="truncate">
                        {selectedCustomerLabel || 'Choose a customer'}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-[280px] p-0" align="start">
                    <div className="border-b px-3 py-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="Search customer..."
                          value={customerSearch}
                          onChange={(e) => {
                            setCustomerSearch(e.target.value);
                            setCustomerOffset(0);
                            setCustomerHasMore(true);
                          }}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto" onScroll={handleCustomerScroll}>
                        {customerOptions.map((customer) => {
                          const label = `${customer.name} (${customer.phone})`;
                          const isSelected = customer.id === selectedCustomer;

                          return (
                            <button
                              key={customer.id}
                              type="button"
                              className={cn(
                                'flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground',
                                isSelected && 'bg-accent text-accent-foreground'
                              )}
                              onClick={() => {
                                setSelectedCustomer(customer.id);
                                setSelectedCustomerLabel(label);
                                setCustomerPickerOpen(false);
                              }}
                            >
                              <Check className={cn('h-4 w-4', isSelected ? 'opacity-100' : 'opacity-0')} />
                              <span className="truncate">{label}</span>
                            </button>
                          );
                        })}
                        {loadingCustomers && (
                          <div className="flex items-center justify-center gap-2 px-3 py-3 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Loading customers...
                          </div>
                        )}
                        {!loadingCustomers && customerOptions.length === 0 && (
                          <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                            No customers found
                          </div>
                        )}
                    </div>
                  </PopoverContent>
                </Popover>

                {ADDRESS_REQUIRED && selectedCustomer && (
                  <>
                    <Label className="mt-4 flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      Delivery Address
                    </Label>
                    <Select value={selectedAddress} onValueChange={setSelectedAddress}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose address" />
                      </SelectTrigger>
                      <SelectContent>
                        {addresses.map((address) => (
                          <SelectItem key={address.id} value={address.id}>
                            {address.label}: {address.addressText}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/80 shadow-sm">
              <CardHeader className="space-y-4">
                <CardTitle>Select Products</CardTitle>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search products"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                {filteredProducts.map((product) => {
                  const item = cart.find((cartItem) => cartItem.productId === product.id);

                  return (
                    <div key={product.id} className="flex flex-col gap-3 rounded-xl border p-3 sm:flex-row">
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-32 w-full rounded-lg sm:h-16 sm:w-16"
                        imageClassName="h-full w-full rounded object-cover"
                      />
                      <div className="flex-1">
                        <p className="line-clamp-2 text-sm font-medium">{product.name}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{product.description}</p>
                        {item ? (
                          <div className="mt-3 flex items-center gap-2">
                            <Button size="icon" variant="outline" onClick={() => updateQuantity(product.id, item.quantity - 1)}>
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
                                  updateQuantity(product.id, nextQuantity);
                                }
                              }}
                            />
                            <Button size="icon" variant="outline" onClick={() => updateQuantity(product.id, item.quantity + 1)}>
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button size="sm" variant="outline" className="mt-3 w-full sm:w-auto" onClick={() => addToCart(product.id)}>
                            <Plus className="h-3 w-3" />
                            Add
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="border-border/80 shadow-sm lg:sticky lg:top-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedCustomerLabel && (
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Customer</p>
                    <p className="mt-1 text-sm font-medium">{selectedCustomerLabel}</p>
                  </div>
                )}

                {cart.map((item) => {
                  const product = products.find((entry) => entry.id === item.productId);
                  return (
                    <div key={item.productId} className="flex gap-3">
                      <ProductImage
                        src={product?.imageUrl}
                        alt={product?.name || 'Product'}
                        className="h-12 w-12 rounded"
                        imageClassName="h-full w-full rounded object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{product?.name}</p>
                        <p className="text-xs">Qty: {item.quantity}</p>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => removeFromCart(item.productId)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  );
                })}

                {cart.length === 0 && (
                  <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                    Add products to build this order.
                  </div>
                )}

                <div className="flex justify-between border-t pt-4 font-medium">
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
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Placing Order...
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Customer</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <Input
              placeholder="Customer Name"
              value={newCustomer.name}
              onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
            />

            <Input
              placeholder="Phone Number"
              value={newCustomer.phone}
              onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value.replace(/\D/g, '') })}
            />

            {ADDRESS_REQUIRED && (
              <Input
                placeholder="Address"
                value={newCustomer.addressText}
                onChange={(e) => setNewCustomer({ ...newCustomer, addressText: e.target.value })}
              />
            )}

            <Button className="w-full" onClick={handleAddCustomer}>
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminPlaceOrder;
