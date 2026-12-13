import { API_BASE_URL } from '../data/menu';

export interface BookingPayload {
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  notes?: string;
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
