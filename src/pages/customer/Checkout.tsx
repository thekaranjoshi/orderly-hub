import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { addressService } from '@/services/addressService';
import { orderService } from '@/services/orderService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { ADDRESS_REQUIRED, APP_NAME } from '@/lib/appConfig';
import { Loader2, CheckCircle, MapPin, Plus } from 'lucide-react';
import { toast } from 'sonner';

const Checkout = () => {
  const { items, clearCart, totalItems } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<any[]>([]);

  const userAddresses = addresses;

  const [selectedAddressId, setSelectedAddressId] = useState(
    userAddresses.find(a => a.isDefault)?.id || userAddresses[0]?.id || ''
  );
  const [showNewAddress, setShowNewAddress] = useState(userAddresses.length === 0);
  const [newAddress, setNewAddress] = useState({ label: '', addressText: '' });
  const [instructions, setInstructions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (items.length === 0) {
      navigate('/cart');
    }
  }, [items.length, navigate]);

useEffect(() => {
  if (!user || !ADDRESS_REQUIRED) return;

  const loadAddresses = async () => {
    try {
      const data = await addressService.listByUser(user.id);
      setAddresses(data);

      // auto-select default or first
      const defaultAddr = data.find(a => a.isDefault);
      if (defaultAddr) setSelectedAddressId(defaultAddr.id);
      else if (data[0]) setSelectedAddressId(data[0].id);

      setShowNewAddress(data.length === 0);
    } catch {
      toast.error('Failed to load addresses');
    }
  };

  loadAddresses();
}, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!user) {
    toast.error('Please login');
    return;
  }

  setIsSubmitting(true);

  try {
    let addressId = selectedAddressId;

    if (ADDRESS_REQUIRED && showNewAddress) {
      const addressText = newAddress.addressText.trim();
      const label = newAddress.label.trim() || 'Address';

      if (!addressText) {
        toast.error('Please enter full address');
        setIsSubmitting(false);
        return;
      }

      const createdAddress = await addressService.create({
        userId: user.id,
        label,
        addressText,
        isDefault: addresses.length === 0,
      });

      setAddresses((prev) => [createdAddress, ...prev]);
      addressId = createdAddress.id;
      setSelectedAddressId(addressId);
      setShowNewAddress(false);
      setNewAddress({ label: '', addressText: '' });
    }

    if (ADDRESS_REQUIRED && !addressId) {
      toast.error('Please select a delivery address');
      setIsSubmitting(false);
      return;
    }

    // 🔴 PLACE ORDER (REAL)
    await orderService.create({
      userId: user.id,
      addressId,
      instructions,
      items: items.map(i => ({
        productId: i.product.id,
        quantity: i.quantity,
      })),
    });

    clearCart();
    toast.success('Order placed successfully!');
    navigate('/orders');

  } catch (err) {
    console.error(err);
    toast.error('Failed to place order');
  } finally {
    setIsSubmitting(false);
  }
};

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-4xl py-6 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl mb-2">Checkout</h1>
          <p className="text-muted-foreground">
            {ADDRESS_REQUIRED ? 'Review your order and select delivery address' : 'Review your order before placing it'}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 md:grid-cols-2 md:gap-8">
            <div className="space-y-6">
              {/* Delivery Address */}
              {ADDRESS_REQUIRED && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-accent" />
                      Delivery Address
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {userAddresses.length > 0 && !showNewAddress && (
                      <RadioGroup
                        value={selectedAddressId}
                        onValueChange={setSelectedAddressId}
                        className="space-y-3"
                      >
                        {userAddresses.map((address) => (
                          <div
                            key={address.id}
                            className="flex items-start space-x-3 p-3 rounded-lg border border-border hover:border-accent/50 transition-colors"
                          >
                            <RadioGroupItem value={address.id} id={address.id} className="mt-1" />
                            <Label htmlFor={address.id} className="flex-1 cursor-pointer">
                              <span className="font-medium">{address.label}</span>
                              {address.isDefault && (
                                <span className="ml-2 text-xs bg-accent/10 text-accent px-2 py-0.5 rounded">
                                  Default
                                </span>
                              )}
                              <p className="text-sm text-muted-foreground mt-1">
                                {address.addressText}
                              </p>
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    )}

                    {showNewAddress && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="label">Address Label</Label>
                          <Input
                            id="label"
                            placeholder="e.g., Home, Office"
                            value={newAddress.label}
                            onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="address">Full Address</Label>
                          <Textarea
                            id="address"
                            placeholder="Enter your complete delivery address"
                            value={newAddress.addressText}
                            onChange={(e) => setNewAddress({ ...newAddress, addressText: e.target.value })}
                            rows={3}
                            required
                          />
                        </div>
                      </div>
                    )}

                    {userAddresses.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                          if (showNewAddress) {
                            const defaultAddr = userAddresses.find(a => a.isDefault);
                            setSelectedAddressId(defaultAddr?.id || userAddresses[0]?.id || '');
                            setShowNewAddress(false);
                          } else {
                            setSelectedAddressId('');
                            setShowNewAddress(true);
                          }
                        }}
                      >
                        {showNewAddress ? 'Use Saved Address' : (
                          <>
                            <Plus className="h-4 w-4" />
                            Add New Address
                          </>
                        )}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Contact Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">{user?.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Phone</span>
                    <span className="font-medium">{user?.phone}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Order Instructions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Label htmlFor="instructions">Special notes for this order</Label>
                  <Textarea
                    id="instructions"
                    placeholder="Example: pack separately, urgent delivery, custom size notes..."
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    rows={4}
                  />
                  <p className="text-xs text-muted-foreground">
                    These notes are shared with the {APP_NAME} team.
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
            <div>
              <Card className="md:sticky md:top-24">
                <CardHeader>
                  <CardTitle className="text-lg">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {items.map((item) => (
                      <div key={item.productId} className="flex gap-3">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                          <img
                            src={item.product.imageUrl}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{item.product.name}</p>
                          <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <Separator />
                  
                  <div className="flex justify-between font-semibold">
                    <span>Total Items</span>
                    <span>{totalItems}</span>
                  </div>
                  
                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Placing Order...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        Place Order
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default Checkout;
