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

const statusColors: Record<OrderStatus, string> = {
  ordered: 'bg-blue-100 text-blue-700',
  packed: 'bg-purple-100 text-purple-700',
  dispatched: 'bg-orange-100 text-orange-700',
  in_transit: 'bg-yellow-100 text-yellow-700',
  delivered: 'bg-green-100 text-green-700',
};

const statusLabels: Record<OrderStatus, string> = {
  ordered: 'Ordered',
  packed: 'Packed',
  dispatched: 'Dispatched',
  in_transit: 'In Transit',
  delivered: 'Delivered',
};

const AdminOrders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, any[]>>({});
  const [addresses, setAddresses] = useState<Record<string, any>>({});
  const [products, setProducts] = useState<Record<string, any>>({});
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [customerFilter, setCustomerFilter] = useState<string>('all');
  const [expandedOrders, setExpandedOrders] = useState<string[]>([]);
  const [messagesByOrder, setMessagesByOrder] = useState<Record<string, any[]>>({});
  const [draftMessages, setDraftMessages] = useState<Record<string, string>>({});
  const [sendingOrderId, setSendingOrderId] = useState<string | null>(null);
  const customerOnlyUsers = customers.filter(u => u.role === 'customer');

  const getCustomer = (userId: string) =>
  customerOnlyUsers.find(c => c.id === userId);
  const getAddress = (addressId: string | null) =>
  (addressId ? addresses[addressId] : undefined);

  useEffect(() => {
  customerService.listAll().then(setCustomers);
}, []);

  const filteredOrders = orders
  .filter(order => {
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

      return (
        orderId.includes(q) ||
        customerName.includes(q)
      );
    }

    return true;
  })
  .sort(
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

  useEffect(() => {
  const loadData = async () => {
    try {
      // 1. Orders
      const ordersData = await orderService.listAll();
      setOrders(ordersData);

      // 2. Products
      const productList = await productService.listAll();
      const productMap: Record<string, any> = {};
      productList.forEach(p => (productMap[p.id] = p));
      setProducts(productMap);

      // 3. Order items & addresses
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

  loadData();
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
  (orderItems[orderId] || []).map(item => ({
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
      <div className="p-4 sm:p-6 lg:p-8">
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
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isExpanded = expandedOrders.includes(order.id);
            const items = getOrderItems(order.id);
            const customer = getCustomer(order.userId);
            const address = getAddress(order.addressId);
            const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

            return (
              <Card key={order.id}>
                <Collapsible open={isExpanded} onOpenChange={() => toggleOrder(order.id)}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3 sm:gap-4">
                          <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                            <Package className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="truncate text-base">Order #{order.id}</CardTitle>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                              <UserIcon className="h-3 w-3" />
                              {customer?.name || 'Unknown'}
                              <span>•</span>
                              {format(new Date(order.createdAt), 'PPP')}
                              <span>•</span>
                              {totalItems} items
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <Badge variant="outline" className={statusColors[order.status]}>
                            {statusLabels[order.status]}
                          </Badge>
                          <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0 space-y-4">
                      {/* Customer & Address */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="p-3 rounded-lg bg-muted/50">
                          <div className="flex items-center gap-2 text-sm font-medium mb-1">
                            <UserIcon className="h-4 w-4 text-muted-foreground" />
                            Customer
                          </div>
                          <p className="text-sm">{customer?.name}</p>
                          <p className="text-xs text-muted-foreground">{customer?.phone}</p>
                        </div>
                        {ADDRESS_REQUIRED && address && (
                          <div className="p-3 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-2 text-sm font-medium mb-1">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              {address.label}
                            </div>
                            <p className="break-words text-sm text-muted-foreground">{address.addressText}</p>
                          </div>
                        )}
                      </div>

                      {/* Status Update */}
                      <div className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center">
                        <span className="text-sm font-medium">Update Status:</span>
                        <Select
                          value={order.status}
                          onValueChange={(value) => updateStatus(order.id, order.status, value as OrderStatus)}
                        >
                          <SelectTrigger className="w-full sm:w-40">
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

                      {order.comment && (
                        <div className="p-3 rounded-lg border border-border">
                          <p className="text-sm font-medium mb-1">Employee Comment</p>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{order.comment}</p>
                        </div>
                      )}

                      {/* Order Items */}
                      <div>
                        <h4 className="text-sm font-medium mb-3">Order Items</h4>
                        <div className="space-y-2">
                          {items.map((item) => (
                            <div key={item.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                              <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                                {item.product && (
                                  <img
                                    src={item.product.imageUrl}
                                    alt={item.product.name}
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium">{item.product?.name || 'Unknown'}</p>
                                <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3 rounded-lg border border-border p-4">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-4 w-4 text-muted-foreground" />
                          <h4 className="text-sm font-medium">Customer Chat</h4>
                        </div>

                        <div className="space-y-3">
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
                                  <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                                    isAdmin
                                      ? 'bg-primary text-primary-foreground'
                                      : 'bg-muted text-foreground'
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

                        <div className="space-y-2">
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

        {filteredOrders.length === 0 && (
          <div className="text-center py-12">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No orders found</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminOrders;
