import type {
  Booking,
  BookingStatus,
  FoodOrder,
  GalleryItem,
  Menu,
  OrderStatus,
  Overview,
  QrLink,
  Settings,
  UploadedImage,
} from './types';

const DEFAULT_API_URL =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? 'https://namaste-darbar-api.onrender.com'
    : 'http://localhost:4000';

const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() || DEFAULT_API_URL
).replace(/\/+$/, '');

const TOKEN_KEY = 'nd_admin_token';

let token = localStorage.getItem(TOKEN_KEY) || '';

export function getToken() {
  return token;
}

export function setToken(next: string) {
  token = next;
  if (next) localStorage.setItem(TOKEN_KEY, next);
  else localStorage.removeItem(TOKEN_KEY);
}

export function apiUrl(path: string) {
  return `${API_URL}${path}`;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...options,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error(
      `Backend se connect nahi ho pa raha (${API_URL}). Check karein ki server chal raha hai.`,
    );
  }

  if (response.status === 401) {
    setToken('');
    window.dispatchEvent(new Event('nd:unauthorized'));
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Request failed (${response.status})`);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  login: (password: string) =>
    request<{ token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  overview: () => request<Overview>('/api/admin/overview'),

  getMenu: () => request<Menu>('/api/admin/menu'),
  saveMenu: (menu: Menu) =>
    request<{ ok: boolean; menu: Menu }>('/api/admin/menu', {
      method: 'PUT',
      body: JSON.stringify(menu),
    }),

  uploadImage: (file: File, folder: 'menu' | 'gallery' | 'general' = 'general') => {
    const formData = new FormData();
    formData.append('folder', folder);
    formData.append('file', file);
    return request<{ ok: boolean; image: UploadedImage }>('/api/admin/images/upload', {
      method: 'POST',
      body: formData,
    });
  },
  deleteImage: (fileId: string) =>
    request<{ ok: boolean }>(`/api/admin/images/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
    }),

  getGallery: () => request<{ items: GalleryItem[] }>('/api/admin/gallery'),
  createGalleryItem: (payload: {
    title: string;
    category: string;
    caption: string;
    url: string;
    fileId: string;
    width?: number | null;
    height?: number | null;
  }) =>
    request<{ ok: boolean; item: GalleryItem }>('/api/admin/gallery', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteGalleryItem: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getLinks: () => request<{ links: QrLink[] }>('/api/admin/links'),
  createLink: (payload: { slug: string; label: string; target: string }) =>
    request<{ ok: boolean; link: QrLink }>('/api/admin/links', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLink: (slug: string, payload: { label?: string; target?: string }) =>
    request<{ ok: boolean; link: QrLink }>(`/api/admin/links/${slug}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteLink: (slug: string) =>
    request<{ ok: boolean }>(`/api/admin/links/${slug}`, { method: 'DELETE' }),

  getBookings: (status?: BookingStatus | 'all') =>
    request<{ bookings: Booking[] }>(
      `/api/admin/bookings${status && status !== 'all' ? `?status=${status}` : ''}`,
    ),
  updateBooking: (id: string, status: BookingStatus) =>
    request<{ ok: boolean; booking: Booking }>(`/api/admin/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteBooking: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/bookings/${id}`, { method: 'DELETE' }),

  getOrders: (status?: OrderStatus | 'all') =>
    request<{ orders: FoodOrder[] }>(
      `/api/admin/orders${status && status !== 'all' ? `?status=${status}` : ''}`,
    ),
  updateOrder: (id: string, status: OrderStatus) =>
    request<{ ok: boolean; order: FoodOrder }>(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteOrder: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/orders/${id}`, { method: 'DELETE' }),

  getSettings: () => request<Settings>('/api/admin/settings'),
  saveSettings: (settings: Partial<Settings>) =>
    request<{ ok: boolean; settings: Settings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean }>('/api/admin/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};
