import fallbackMenu from './menu.json';

export type Dietary = 'veg' | 'non-veg' | 'egg';

export interface MenuItem {
  id: string;
  name: string;
  price: string;
  dietary: Dietary;
  available: boolean;
  featured: boolean;
  description?: string;
  imageUrl?: string;
  imageFileId?: string;
}

export function imageKitSrc(url: string, transform = 'w-600,h-400,fo-auto'): string {
  if (!url) return '';
  if (!url.startsWith('https://ik.imagekit.io/')) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}tr=${transform}`;
}

export interface MenuCategory {
  id: string;
  name: string;
  items: MenuItem[];
}

export interface Menu {
  currency: string;
  updatedAt?: string;
  note?: string;
  categories: MenuCategory[];
}

/**
 * Bundled copy of the restaurant menu. The live version comes from the backend
 * API (admin panel se editable); this copy is the offline fallback.
 */
export const FALLBACK_MENU = fallbackMenu as Menu;

export const API_BASE_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:4000'
).replace(/\/+$/, '');

export async function fetchMenu(signal?: AbortSignal): Promise<Menu> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/menu`, { signal });
    if (!response.ok) throw new Error(`Menu API responded ${response.status}`);
    const data = (await response.json()) as Menu;
    if (!data || !Array.isArray(data.categories)) throw new Error('Invalid menu payload');
    return data;
  } catch {
    return FALLBACK_MENU;
  }
}

export function countItems(menu: Menu): number {
  return menu.categories.reduce((sum, category) => sum + category.items.length, 0);
}

export function formatPrice(price: string): string {
  if (!price || !price.trim()) return 'Ask';
  return price
    .split('/')
    .map((part) => `₹${part.trim()}`)
    .join(' / ');
}

export function dietaryLabel(dietary: Dietary): string {
  if (dietary === 'veg') return 'Veg';
  if (dietary === 'egg') return 'Egg';
  return 'Non-Veg';
}
