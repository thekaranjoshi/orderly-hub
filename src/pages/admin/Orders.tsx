import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { customerService } from '@/services/customerService';
import { addressService } from '@/services/addressService';
import { orderService } from '@/services/orderService';
import { productService } from '@/services/productService';
import { OrderStatus } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, Search, Package, MapPin, User as UserIcon, MessageSquare, Send } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { canTransitionOrderStatus } from '@/lib/orderStatus';
import { ADDRESS_REQUIRED } from '@/lib/appConfig';
import { orderMessageService } from '@/services/orderMessageService';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const statusColors: Record<OrderStatus, string> = {
  ordered: 'border-blue-200 bg-blue-100 text-blue-900',
  packed: 'border-purple-200 bg-purple-100 text-purple-900',
  dispatched: 'border-orange-200 bg-orange-100 text-orange-900',
  in_transit: 'border-yellow-300 bg-yellow-100 text-yellow-900',
  delivered: 'border-green-200 bg-green-100 text-green-900',
};

const statusLabels: Record<OrderStatus, string> = {
  ordered: 'Ordered',
  packed: 'Packed',
  dispatched: 'Dispatched',
  in_transit: 'In Transit',
  delivered: 'Delivered',
};

const orderStatusFlow: OrderStatus[] = ['ordered', 'packed', 'dispatched', 'in_transit', 'delivered'];

const AdminOrders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, any[]>>({});
  const [addresses, setAddresses] = useState<Record<string, any>>({});
  const [products, setProducts] = useState<Record<string, any>>({});
  const [search, setSearch] = useState('');
  const [orderTab, setOrderTab] = useState('open');
  const [customers, setCustomers] = useState<any[]>([]);
  const [customerFilter, setCustomerFilter] = useState<string>('all');
  const [expandedOrders, setExpandedOrders] = useState<string[]>([]);
  const [messagesByOrder, setMessagesByOrder] = useState<Record<string, any[]>>({});
  const [draftMessages, setDraftMessages] = useState<Record<string, string>>({});
  const [sendingOrderId, setSendingOrderId] = useState<string | null>(null);
  const customerOnlyUsers = customers.filter((u) => u.role === 'customer');

  const getCustomer = (userId: string) =>
    customerOnlyUsers.find((c) => c.id === userId);
  const getAddress = (addressId: string | null) =>
    (addressId ? addresses[addressId] : undefined);

  useEffect(() => {
    customerService.listAll().then(setCustomers);
  }, []);

  const filteredOrders = orders
    .filter((order) => {
      const customer = getCustomer(order.userId);

    // dropdown filter
      if (customerFilter !== 'all' && order.userId !== customerFilter) {
        return false;
      }

    // search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const customerName = (customer?.name || '').toLowerCase();
        const orderId = String(order.id || '').toLowerCase();

        return orderId.includes(q) || customerName.includes(q);
      }

      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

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

  useEffect(() => {
    const loadData = async () => {
      try {
        const [ordersData, productList] = await Promise.all([
          orderService.listAll(),
          productService.listAll(),
        ]);

        setOrders(ordersData);

        const productMap: Record<string, any> = {};
        productList.forEach((product) => {
          productMap[product.id] = product;
        });
        setProducts(productMap);

        const itemsEntries = await Promise.all(
          ordersData.map(async (order) => [order.id, await orderService.getItemsByOrder(order.id)] as const)
        );
        setOrderItems(Object.fromEntries(itemsEntries));

        if (!ADDRESS_REQUIRED) {
          setAddresses({});
          return;
        }

        const uniqueUserIds = [
          ...new Set(ordersData.filter((order) => order.addressId).map((order) => order.userId)),
        ];
        const addressEntries = await Promise.all(
          uniqueUserIds.map(async (userId) => [userId, await addressService.listByUser(userId)] as const)
        );

        const addressMap: Record<string, any> = {};
        addressEntries.forEach(([, userAddresses]) => {
          userAddresses.forEach((address) => {
            addressMap[address.id] = address;
          });
        });
        setAddresses(addressMap);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load orders');
      }
    };

    void loadData();
  }, []);

  const updateStatus = async (orderId: string, currentStatus: OrderStatus, newStatus: OrderStatus) => {
    if (!canTransitionOrderStatus(currentStatus, newStatus)) {
      toast.error('Please update status in sequence');
      return;
    }

    try {
      await orderService.updateStatus(orderId, newStatus);
      setOrders(await orderService.listAll());
      toast.success(`Order status updated to ${statusLabels[newStatus]}`);
    } catch {
      toast.error('Please update status in sequence');
    }
  };

  const getOrderItems = (orderId: string) =>
    (orderItems[orderId] || []).map((item) => ({
      ...item,
      product: products[item.productId],
    }));
  const getMessages = (orderId: string) => messagesByOrder[orderId] || [];

  const sendMessage = async (orderId: string) => {
    const message = draftMessages[orderId]?.trim();

    if (!user) {
      toast.error('Admin profile not available');
      return;
    }

    if (!message) {
      toast.error('Please write a message');
      return;
    }

    setSendingOrderId(orderId);
    try {
      const createdMessage = await orderMessageService.create({
        orderId,
        senderUserId: user.id,
        senderRole: 'admin',
        message,
      });

      setMessagesByOrder((prev) => ({
        ...prev,
        [orderId]: [...(prev[orderId] || []), createdMessage],
      }));
      setDraftMessages((prev) => ({ ...prev, [orderId]: '' }));
      toast.success('Reply sent');
    } catch (error) {
      console.error(error);
      toast.error('Failed to send reply');
    } finally {
      setSendingOrderId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl mb-2">Orders</h1>
          <p className="text-muted-foreground">View and manage all orders</p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search orders or customers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={customerFilter} onValueChange={setCustomerFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by customer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Customers</SelectItem>
              {customerOnlyUsers.map(customer => (
                <SelectItem key={customer.id} value={customer.id}>
                  {customer.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Orders List */}
      <Tabs value={orderTab} onValueChange={setOrderTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="open">Open ({filteredOrders.filter((order) => order.status !== 'delivered').length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({filteredOrders.filter((order) => order.status === 'delivered').length})</TabsTrigger>
        </TabsList>
        {(['open', 'completed'] as const).map((tab) => <TabsContent key={tab} value={tab} className="mt-0">
        <div className="space-y-4">
        {filteredOrders.filter((order) => tab === 'completed' ? order.status === 'delivered' : order.status !== 'delivered').map((order) => {
            const isExpanded = expandedOrders.includes(order.id);
            const items = getOrderItems(order.id);
            const customer = getCustomer(order.userId);
            const address = getAddress(order.addressId);
            const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

            return (
              <Card key={order.id} className="overflow-hidden border-border/80 shadow-sm">
                <Collapsible open={isExpanded} onOpenChange={() => toggleOrder(order.id)}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer transition-colors hover:bg-muted/50">
                      <div className="space-y-3 sm:hidden">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                              <Package className="h-5 w-5 text-muted-foreground" />
                            </div>
                            <div className="min-w-0">
                              <CardTitle className="text-base">Order #{order.id}</CardTitle>
                              <p className="mt-1 text-sm text-muted-foreground">{customer?.name || 'Unknown'}</p>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                            <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          <div className="rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                            {format(new Date(order.createdAt), 'PPP')}
                          </div>
                          <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2">
                            <span className="text-sm text-muted-foreground">{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
                            <Badge variant="outline" className={`shrink-0 capitalize ${statusColors[order.status]}`}>
                              {statusLabels[order.status]}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="hidden sm:flex sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                        <div className="flex items-center gap-4">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                            <Package className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="truncate text-base">Order #{order.id}</CardTitle>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <UserIcon className="h-3 w-3" />
                                {customer?.name || 'Unknown'}
                              </span>
                              <span>{format(new Date(order.createdAt), 'PPP')}</span>
                              <span>{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <Badge variant="outline" className={`shrink-0 capitalize ${statusColors[order.status]}`}>
                            {statusLabels[order.status]}
                          </Badge>
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                            <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="min-w-0 space-y-4 overflow-hidden pt-0">
                      <div className="grid grid-cols-2 gap-2 sm:hidden">
                        {orderStatusFlow.map((status, index) => {
                          const currentIndex = orderStatusFlow.indexOf(order.status);
                          const isCompleted = index <= currentIndex;
                          const isCurrent = index === currentIndex;

                          return (
                            <div
                              key={status}
                              className={`rounded-xl border p-3 ${
                                isCompleted ? 'border-primary/25 bg-primary/10' : 'border-border bg-muted/60'
                              } ${isCurrent ? 'ring-2 ring-primary/20' : ''}`}
                            >
                              <div className="flex items-center gap-2">
                                <div
                                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                                    isCompleted
                                      ? 'bg-primary text-primary-foreground'
                                      : 'bg-secondary text-secondary-foreground'
                                  }`}
                                >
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
                          {orderStatusFlow.map((status, index) => {
                            const currentIndex = orderStatusFlow.indexOf(order.status);
                            const isCompleted = index <= currentIndex;
                            const isCurrent = index === currentIndex;

                            return (
                              <div key={status} className="flex items-center">
                                <div className="flex flex-col items-center">
                                  <div
                                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                                      isCompleted
                                        ? 'bg-success text-success-foreground'
                                        : 'bg-secondary text-secondary-foreground'
                                    } ${isCurrent ? 'ring-2 ring-success ring-offset-2 ring-offset-background' : ''}`}
                                  >
                                    {index + 1}
                                  </div>
                                  <span className={`mt-1 text-[11px] ${isCompleted ? 'text-foreground' : 'text-secondary-foreground'}`}>
                                    {statusLabels[status]}
                                  </span>
                                </div>
                                {index < orderStatusFlow.length - 1 && (
                                  <div className={`mx-1 h-0.5 w-7 ${index < currentIndex ? 'bg-success' : 'bg-secondary'}`} />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Customer & Address */}
                      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                        <div className="rounded-xl border border-border bg-muted/40 p-3">
                          <div className="mb-1 flex items-center gap-2 text-sm font-medium">
                            <UserIcon className="h-4 w-4 text-muted-foreground" />
                            Customer
                          </div>
                          <p className="text-sm">{customer?.name}</p>
                          <p className="text-xs text-muted-foreground">{customer?.phone}</p>
                        </div>
                        {ADDRESS_REQUIRED && address && (
                          <div className="rounded-xl border border-border bg-muted/40 p-3">
                            <div className="mb-1 flex items-center gap-2 text-sm font-medium">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              {address.label}
                            </div>
                            <p className="break-words text-sm text-foreground/85">{address.addressText}</p>
                          </div>
                        )}
                      </div>

                      {/* Status Update */}
                      <div className="rounded-xl border border-border p-3">
                        <div className="flex flex-col gap-3">
                          <div>
                            <p className="text-sm font-medium">Update Status</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Move the order forward in sequence.
                            </p>
                          </div>
                          <Select
                            value={order.status}
                            onValueChange={(value) => updateStatus(order.id, order.status, value as OrderStatus)}
                          >
                            <SelectTrigger className="w-full sm:w-48">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(statusLabels).map(([value, label]) => (
                                <SelectItem
                                  key={value}
                                  value={value}
                                  disabled={!canTransitionOrderStatus(order.status, value as OrderStatus)}
                                >
                                  {label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {order.comment && (
                        <div className="rounded-xl border border-border p-3">
                          <p className="mb-1 text-sm font-medium">Employee Comment</p>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{order.comment}</p>
                        </div>
                      )}

                      {order.instructions && (
                        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                          <p className="mb-1 text-sm font-medium">Customer Instructions</p>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{order.instructions}</p>
                        </div>
                      )}

                      {/* Order Items */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-medium">Order Items</h4>
                        <div className="space-y-3">
                          {items.map((item) => (
                            <div key={item.id} className="flex min-w-0 gap-3 rounded-xl border border-border p-3">
                              <div className="h-16 w-16 overflow-hidden rounded-lg bg-muted flex-shrink-0">
                                {item.product && (
                                  <img
                                    src={item.product.imageUrl}
                                    alt={item.product.name}
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium">{item.product?.name || 'Unknown'}</p>
                                <p className="text-sm text-muted-foreground">Quantity: {item.quantity}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4 rounded-xl border border-border p-4">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-4 w-4 text-muted-foreground" />
                          <h4 className="text-sm font-medium">Customer Chat</h4>
                        </div>

                        <div className="max-h-80 min-w-0 space-y-3 overflow-x-hidden overflow-y-auto rounded-xl bg-muted/30 p-3 pr-2">
                          {getMessages(order.id).length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                              No messages on this order yet.
                            </p>
                          ) : (
                            getMessages(order.id).map((message) => {
                              const isAdmin = message.senderRole === 'admin';
                              return (
                                <div
                                  key={message.id}
                                  className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                                >
                                  <div className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm sm:max-w-[85%] ${
                                    isAdmin
                                      ? 'bg-primary text-primary-foreground'
                                      : 'border border-border/70 bg-card text-foreground shadow-sm'
                                  }`}>
                                    <p className="text-xs font-medium opacity-80">
                                      {isAdmin ? 'Admin' : 'Customer'}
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

                        <div className="min-w-0 space-y-3 rounded-xl border border-border/70 p-3">
                          <Textarea
                            placeholder="Reply to the customer about this order..."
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
                            {sendingOrderId === order.id ? 'Sending...' : 'Send Reply'}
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
        {filteredOrders.filter((order) => tab === 'completed' ? order.status === 'delivered' : order.status !== 'delivered').length === 0 && (
          <div className="text-center py-12">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No orders found</p>
          </div>
        )}
        </TabsContent>)}
      </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default AdminOrders;
