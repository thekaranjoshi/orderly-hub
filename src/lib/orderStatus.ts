import { OrderStatus } from '@/types';

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'ordered',
  'packed',
  'dispatched',
  'in_transit',
  'delivered',
];

export const canTransitionOrderStatus = (
  currentStatus: OrderStatus,
  nextStatus: OrderStatus
) => {
  if (currentStatus === nextStatus) return true;

  const currentIndex = ORDER_STATUS_SEQUENCE.indexOf(currentStatus);
  if (currentIndex === -1) return false;

  return ORDER_STATUS_SEQUENCE[currentIndex + 1] === nextStatus;
};
