import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { useAuth } from '@/contexts/AuthContext';
import { OrderStatus } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Package, ChevronDown, MapPin, Calendar, MessageSquare, Send, Minus, Plus, Save, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { orderService } from '@/services/orderService';
import { addressService } from '@/services/addressService';
import { productService } from '@/services/productService';
import { ADDRESS_REQUIRED } from '@/lib/appConfig';
import { orderMessageService } from '@/services/orderMessageService';
import { toast } from 'sonner';

const statusColors: Record<OrderStatus, string> = {
  ordered: 'bg-blue-100 text-blue-900 border-blue-200',
  packed: 'bg-purple-100 text-purple-900 border-purple-200',
  dispatched: 'bg-orange-100 text-orange-900 border-orange-200',
  in_transit: 'bg-yellow-100 text-yellow-900 border-yellow-300',
  delivered: 'bg-green-100 text-green-900 border-green-200',
};

const statusLabels: Record<OrderStatus, string> = {
  ordered: 'Ordered',
  packed: 'Packed',
  dispatched: 'Dispatched',
  in_transit: 'In Transit',
  delivered: 'Delivered',
};

const CustomerOrders = () => {
  const { user } = useAuth();
  const [expandedOrders, setExpandedOrders] = useState<string[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, any[]>>({});
  const [addresses, setAddresses] = useState<Record<string, any>>({});
  const [products, setProducts] = useState<Record<string, any>>({});
  const [messagesByOrder, setMessagesByOrder] = useState<Record<string, any[]>>({});
  const [draftMessages, setDraftMessages] = useState<Record<string, string>>({});
  const [draftInstructions, setDraftInstructions] = useState<Record<string, string>>({});
  const [addProductByOrder, setAddProductByOrder] = useState<Record<string, string>>({});
  const [addQuantityByOrder, setAddQuantityByOrder] = useState<Record<string, number>>({});
  const [sendingOrderId, setSendingOrderId] = useState<string | null>(null);
  const [actionOrderId, setActionOrderId] = useState<string | null>(null);

  useEffect(() => {
  if (!user) return;

  const loadOrders = async () => {
    try {
      // 1. Load user orders
      const ordersData = await orderService.listByUser(user.id);
      setOrders(ordersData);
      setDraftInstructions(Object.fromEntries(ordersData.map((order) => [order.id, order.instructions || ''])));

      // 2. Load products once
      const productList = await productService.listAll();
      const productMap: Record<string, any> = {};
      productList.forEach(p => (productMap[p.id] = p));
      setProducts(productMap);

      // 3. Load order items & addresses
      const itemsMap: Record<string, any[]> = {};
      const addressMap: Record<string, any> = {};

      for (const order of ordersData) {
        itemsMap[order.id] = await orderService.getItemsByOrder(order.id);

        if (ADDRESS_REQUIRED && order.addressId && !addressMap[order.addressId]) {
          const userAddresses = await addressService.listByUser(order.userId);
          userAddresses.forEach(a => {
            addressMap[a.id] = a;
          });
        }
      }

      setOrderItems(itemsMap);
      setAddresses(addressMap);
    } catch (err) {
      console.error(err);
    }
  };

  loadOrders();
}, [user]);

  const refreshOrderItems = async (orderId: string) => {
    setOrderItems((prev) => ({ ...prev, [orderId]: [] }));
    const nextItems = await orderService.getItemsByOrder(orderId);
    setOrderItems((prev) => ({ ...prev, [orderId]: nextItems }));
  };

  const userOrders = orders.sort(
  (a, b) =>
    new Date(b.createdAt).getTime() -
    new Date(a.createdAt).getTime()
);

  const toggleOrder = (orderId: string) => {
    setExpandedOrders(prev =>
      prev.includes(orderId)
        ? prev.filter(id => id !== orderId)
        : [...prev, orderId]
    );
  };

  useEffect(() => {
    if (!expandedOrders.length) return;

    let active = true;

    const loadMessages = async () => {
      try {
        const results = await Promise.all(
          expandedOrders.map(async (orderId) => [orderId, await orderMessageService.listByOrder(orderId)] as const)
        );

        if (!active) return;

        setMessagesByOrder((prev) => {
          const next = { ...prev };
          results.forEach(([orderId, messages]) => {
            next[orderId] = messages;
          });
          return next;
        });
      } catch (error) {
        console.error(error);
      }
    };

    loadMessages();
    const interval = window.setInterval(loadMessages, 15000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [expandedOrders]);

  const getOrderItems = (orderId: string) =>
  (orderItems[orderId] || []).map(item => ({
    ...item,
    product: products[item.productId],
  }));

  const getAddress = (addressId: string | null) => (addressId ? addresses[addressId] : undefined);
  const getMessages = (orderId: string) => messagesByOrder[orderId] || [];
  const canModifyOrder = (status: OrderStatus) => status === 'ordered' || status === 'packed';

  const saveInstructions = async (orderId: string) => {
    setActionOrderId(orderId);
    try {
      await orderService.updateInstructions(orderId, draftInstructions[orderId] || '');
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, instructions: draftInstructions[orderId] || '' } : order
        )
      );
      toast.success('Order instructions updated');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update instructions');
    } finally {
      setActionOrderId(null);
    }
  };

  const updateItemQuantity = async (orderId: string, itemId: string, quantity: number) => {
    setActionOrderId(orderId);
    try {
      await orderService.updateItemQuantity(itemId, quantity);
      await refreshOrderItems(orderId);
      toast.success(quantity <= 0 ? 'Item removed' : 'Quantity updated');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update order');
    } finally {
      setActionOrderId(null);
    }
  };

  const addProductToOrder = async (orderId: string) => {
    const productId = addProductByOrder[orderId];
    const quantity = addQuantityByOrder[orderId] || 1;

    if (!productId) {
      toast.error('Select a product to add');
      return;
    }

    setActionOrderId(orderId);
    try {
      await orderService.addItem(orderId, productId, quantity);
      await refreshOrderItems(orderId);
      setAddProductByOrder((prev) => ({ ...prev, [orderId]: '' }));
      setAddQuantityByOrder((prev) => ({ ...prev, [orderId]: 1 }));
      toast.success('Product added to order');
    } catch (error) {
      console.error(error);
      toast.error('Failed to add product');
    } finally {
      setActionOrderId(null);
    }
  };

  const deleteOrder = async (orderId: string) => {
    setActionOrderId(orderId);
    try {
      await orderService.remove(orderId);
      setOrders((prev) => prev.filter((order) => order.id !== orderId));
      toast.success('Order deleted');
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete order');
    } finally {
      setActionOrderId(null);
    }
  };

  const sendMessage = async (orderId: string) => {
    if (!user) return;

    const message = draftMessages[orderId]?.trim();
    if (!message) {
      toast.error('Please write a message');
      return;
    }

    setSendingOrderId(orderId);
    try {
      const createdMessage = await orderMessageService.create({
        orderId,
        senderUserId: user.id,
        senderRole: 'customer',
        message,
      });

      setMessagesByOrder((prev) => ({
        ...prev,
        [orderId]: [...(prev[orderId] || []), createdMessage],
      }));
      setDraftMessages((prev) => ({ ...prev, [orderId]: '' }));
      toast.success('Message sent');
    } catch (error) {
      console.error(error);
      toast.error('Failed to send message');
    } finally {
      setSendingOrderId(null);
    }
  };

  if (userOrders.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-16">
          <div className="max-w-md mx-auto text-center">
            <div className="h-20 w-20 mx-auto mb-6 rounded-full bg-muted flex items-center justify-center">
              <Package className="h-10 w-10 text-muted-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">No orders yet</h1>
            <p className="text-muted-foreground">
              Start shopping to see your orders here
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-6 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl mb-2">My Orders</h1>
          <p className="text-muted-foreground">Track and view your order history</p>
        </div>

        <div className="space-y-4">
          {userOrders.map((order) => {
            const isExpanded = expandedOrders.includes(order.id);
            const items = getOrderItems(order.id);
            const address = getAddress(order.addressId);
            const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
            const isEditable = canModifyOrder(order.status);

            return (
              <Card key={order.id}>
                <Collapsible open={isExpanded} onOpenChange={() => toggleOrder(order.id)}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3 sm:gap-4">
                          <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                            <Package className="h-6 w-6 text-muted-foreground" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="truncate text-base">Order #{order.id}</CardTitle>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(order.createdAt), 'PPP')}
                              <span>•</span>
                              <span>{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <Badge variant="outline" className={statusColors[order.status]}>
                            {statusLabels[order.status]}
                          </Badge>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <CardContent className="min-w-0 space-y-4 overflow-hidden pt-0">
                      {/* Status Timeline */}
                      <div className="grid grid-cols-2 gap-2 sm:hidden">
                        {(['ordered', 'packed', 'dispatched', 'in_transit', 'delivered'] as OrderStatus[]).map((status, index, arr) => {
                          const statusIndex = arr.indexOf(order.status);
                          const isCompleted = index <= statusIndex;
                          const isCurrent = index === statusIndex;

                          return (
                            <div
                              key={status}
                              className={`rounded-xl border p-3 ${
                                isCompleted ? 'border-primary/25 bg-primary/10' : 'border-border bg-muted/60'
                              } ${isCurrent ? 'ring-2 ring-primary/20' : ''}`}
                            >
                              <div className="flex items-center gap-2">
                                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                                  isCompleted ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
                                }`}>
                                  {index + 1}
                                </div>
                                <span className={`text-xs font-medium ${isCompleted ? 'text-foreground' : 'text-secondary-foreground'}`}>
                                  {statusLabels[status]}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="hidden overflow-x-auto py-2 sm:block">
                        <div className="flex min-w-max items-center gap-2 px-2">
                          {(['ordered', 'packed', 'dispatched', 'in_transit', 'delivered'] as OrderStatus[]).map((status, index, arr) => {
                            const statusIndex = arr.indexOf(order.status);
                            const isCompleted = index <= statusIndex;
                            const isCurrent = index === statusIndex;

                            return (
                              <div key={status} className="flex items-center">
                                <div className="flex flex-col items-center">
                                  <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                                    isCompleted ? 'bg-success text-success-foreground' : 'bg-secondary text-secondary-foreground'
                                  } ${isCurrent ? 'ring-2 ring-success ring-offset-2 ring-offset-background' : ''}`}>
                                    {index + 1}
                                  </div>
                                  <span className={`mt-1 text-[11px] ${isCompleted ? 'text-foreground' : 'text-secondary-foreground'}`}>
                                    {statusLabels[status]}
                                  </span>
                                </div>
                                {index < arr.length - 1 && (
                                  <div className={`h-0.5 w-8 mx-1 ${index < statusIndex ? 'bg-success' : 'bg-secondary'}`} />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Delivery Address */}
                      {ADDRESS_REQUIRED && address && (
                        <div className="mb-4 p-3 rounded-lg bg-muted/50">
                          <div className="flex items-start gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <div>
                              <span className="font-medium">{address.label}: </span>
                              <span className="text-foreground/85">{address.addressText}</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {order.comment && (
                        <div className="mb-4 p-3 rounded-lg border border-border">
                          <p className="text-sm font-medium mb-1">Order Comment</p>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{order.comment}</p>
                        </div>
                      )}

                      <div className="mb-4 rounded-lg border border-border p-3">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium">Order Instructions</p>
                            <p className="text-xs text-muted-foreground">
                              {isEditable ? 'You can update these notes until the order is dispatched.' : 'Instructions are locked after dispatch.'}
                            </p>
                          </div>
                          {!isEditable && (
                            <Badge variant="secondary">Locked</Badge>
                          )}
                        </div>
                        {isEditable ? (
                          <div className="space-y-2">
                            <Textarea
                              placeholder="Add notes for this order..."
                              value={draftInstructions[order.id] ?? order.instructions ?? ''}
                              onChange={(e) =>
                                setDraftInstructions((prev) => ({ ...prev, [order.id]: e.target.value }))
                              }
                              rows={3}
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => saveInstructions(order.id)}
                              disabled={actionOrderId === order.id}
                            >
                              <Save className="h-4 w-4" />
                              Save Instructions
                            </Button>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {order.instructions || 'No instructions added.'}
                          </p>
                        )}
                      </div>

                      {/* Order Items */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <h4 className="text-sm font-medium">Order Items</h4>
                          {isEditable && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="border-destructive/30 text-destructive hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive"
                              onClick={() => deleteOrder(order.id)}
                              disabled={actionOrderId === order.id}
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete Order
                            </Button>
                          )}
                        </div>
                        {items.map((item) => (
                          <div key={item.id} className="flex gap-3 p-3 rounded-lg border border-border">
                            <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                              {item.product && (
                                <img
                                  src={item.product.imageUrl}
                                  alt={item.product.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="flex-1">
                              <p className="font-medium">{item.product?.name || 'Unknown Product'}</p>
                              {isEditable ? (
                                <div className="mt-2 flex items-center gap-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => updateItemQuantity(order.id, item.id, item.quantity - 1)}
                                    disabled={actionOrderId === order.id}
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </Button>
                                  <Input
                                    type="number"
                                    min="0"
                                    value={item.quantity}
                                    onChange={(e) =>
                                      updateItemQuantity(order.id, item.id, parseInt(e.target.value, 10) || 0)
                                    }
                                    className="h-8 w-16 text-center"
                                    disabled={actionOrderId === order.id}
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => updateItemQuantity(order.id, item.id, item.quantity + 1)}
                                    disabled={actionOrderId === order.id}
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => updateItemQuantity(order.id, item.id, 0)}
                                    disabled={actionOrderId === order.id}
                                  >
                                    Remove
                                  </Button>
                                </div>
                              ) : (
                                <p className="text-sm text-muted-foreground">Quantity: {item.quantity}</p>
                              )}
                            </div>
                          </div>
                        ))}

                        {isEditable && (
                          <div className="rounded-lg border border-dashed border-border p-3">
                            <p className="mb-3 text-sm font-medium">Add another product</p>
                            <div className="grid gap-2 sm:grid-cols-[1fr_90px_auto]">
                              <Select
                                value={addProductByOrder[order.id] || ''}
                                onValueChange={(value) =>
                                  setAddProductByOrder((prev) => ({ ...prev, [order.id]: value }))
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select product" />
                                </SelectTrigger>
                                <SelectContent>
                                  {Object.values(products)
                                    .filter((product: any) => product?.isActive)
                                    .map((product: any) => (
                                      <SelectItem key={product.id} value={product.id}>
                                        {product.name}
                                      </SelectItem>
                                    ))}
                                </SelectContent>
                              </Select>
                              <Input
                                type="number"
                                min="1"
                                value={addQuantityByOrder[order.id] || 1}
                                onChange={(e) =>
                                  setAddQuantityByOrder((prev) => ({
                                    ...prev,
                                    [order.id]: Math.max(1, parseInt(e.target.value, 10) || 1),
                                  }))
                                }
                              />
                              <Button
                                type="button"
                                onClick={() => addProductToOrder(order.id)}
                                disabled={actionOrderId === order.id}
                              >
                                <Plus className="h-4 w-4" />
                                Add
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-6 space-y-3 rounded-lg border border-border p-4">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-4 w-4 text-muted-foreground" />
                          <h4 className="text-sm font-medium">Order Support Chat</h4>
                        </div>

                        <div className="space-y-3">
                          {getMessages(order.id).length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                              Ask the admin about missing, damaged, or incorrect items for this order.
                            </p>
                          ) : (
                            getMessages(order.id).map((message) => {
                              const isCustomer = message.senderRole === 'customer';

                              return (
                                <div
                                  key={message.id}
                                  className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                                >
                                  <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                                    isCustomer
                                      ? 'bg-primary text-primary-foreground'
                                      : 'border border-border/70 bg-card text-foreground shadow-sm'
                                  }`}>
                                    <p className="text-xs font-medium opacity-80">
                                      {isCustomer ? 'You' : 'Admin'}
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap break-words">{message.message}</p>
                                    <p className="mt-1 text-[11px] opacity-70">
                                      {format(new Date(message.createdAt), 'PP p')}
                                    </p>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <div className="space-y-2">
                          <Textarea
                            placeholder="Write your message about this order..."
                            value={draftMessages[order.id] || ''}
                            onChange={(e) =>
                              setDraftMessages((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            rows={3}
                          />
                          <Button
                            type="button"
                            className="w-full sm:w-auto"
                            onClick={() => sendMessage(order.id)}
                            disabled={sendingOrderId === order.id}
                          >
                            <Send className="h-4 w-4" />
                            {sendingOrderId === order.id ? 'Sending...' : 'Send Message'}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default CustomerOrders;
