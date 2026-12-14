import { API_BASE_URL } from '../data/menu';

export interface BookingPayload {
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  notes?: string;
}

export interface OrderItemPayload {
  itemId: string;
  name: string;
  variant?: string;
  unitPrice: number;
  priceLabel: string;
  quantity: number;
}

export interface OrderPayload {
  customerName: string;
  phone: string;
  orderType: 'dine-in' | 'takeaway' | 'delivery';
  tableOrAddress?: string;
  date: string;
  time: string;
  specialRequest?: string;
  items: OrderItemPayload[];
  source?: string;
}

/**
 * Saves the booking request in the restaurant dashboard (admin panel).
 * Resolves to false when the backend is unreachable - the WhatsApp flow
 * still works in that case, so failures are silent by design.
 */
export async function submitBooking(payload: BookingPayload): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Saves the food order in MongoDB / Admin Panel.
 * Returns `{ ok, orderId }` so WhatsApp checkout still proceeds if backend is offline.
 */
export async function submitOrder(
  payload: OrderPayload,
): Promise<{ ok: boolean; orderId?: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) return { ok: false };
    const data = (await response.json()) as { ok?: boolean; order?: { id?: string } };
    return { ok: Boolean(data.ok), orderId: data.order?.id };
  } catch {
    return { ok: false };
  }
}
