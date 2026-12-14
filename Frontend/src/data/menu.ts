import fallbackMenu from './menu.json';
import curryImg from '../assets/images/dish_butter_curry_naan_1796569030639.jpg';
import dessertImg from '../assets/images/dish_dessert_gulab.jpg';
import drinksImg from '../assets/images/dish_drinks_mint_cooler.jpg';
import rollsImg from '../assets/images/dish_street_rolls_momos_1796569030773.jpg';
import tandooriImg from '../assets/images/dish_tandoori_starters_1796569029905.jpg';
import feastImg from '../assets/images/gallery_family_feast_1796569030895.jpg';
import biryaniImg from '../assets/images/hero_royal_biryani_1796569031265.jpg';
import tableImg from '../assets/images/about_royal_family_table_1796570582228.jpg';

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

export interface PriceVariant {
  key: string;
  label: string;
  unitPrice: number;
  priceLabel: string;
}

export function imageKitSrc(url: string, transform = 'w-600,h-400,fo-auto'): string {
  if (!url) return '';
  if (!url.startsWith('https://ik.imagekit.io/')) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}tr=${transform}`;
}

const CATEGORY_IMAGES: Record<string, string> = {
  soup: tableImg,
  starter: tandooriImg,
  pakora: rollsImg,
  roll: rollsImg,
  'burger-and-fries': rollsImg,
  pasta: rollsImg,
  '65': tandooriImg,
  chowmein: rollsImg,
  chinese: tandooriImg,
  'chinese-combo': rollsImg,
  tandoor: tandooriImg,
  'tawa-junction': curryImg,
  breakfast: curryImg,
  veg: curryImg,
  'paneer-junction': curryImg,
  'non-veg': '/assets/menu-hero-bg.jpg',
  daal: curryImg,
  biryani: '/assets/aistudio/image_19f25069.png',
  rice: biryaniImg,
  thali: feastImg,
  raita: tableImg,
  salad: feastImg,
  papad: tableImg,
  dessert: dessertImg,
  drink: drinksImg,
};

export function getDishImage(item: MenuItem, categoryId?: string): string {
  if (item.imageUrl) {
    return imageKitSrc(item.imageUrl, 'w-240,h-240,fo-auto');
  }
  return (categoryId && CATEGORY_IMAGES[categoryId]) || biryaniImg;
}

export function parsePriceVariants(price: string): PriceVariant[] {
  const clean = (price || '').trim();
  if (!clean) {
    return [{ key: 'ask', label: '', unitPrice: 0, priceLabel: 'Ask' }];
  }
  const parts = clean
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    const num = Number(parts[0]?.replace(/[^0-9.]/g, '') || 0);
    return [
      {
        key: 'std',
        label: '',
        unitPrice: Number.isFinite(num) ? num : 0,
        priceLabel: num > 0 ? `₹${parts[0]}` : parts[0] || 'Ask',
      },
    ];
  }
  const labels = ['Full / Dry', 'Half / Gravy'];
  return parts.map((part, index) => {
    const num = Number(part.replace(/[^0-9.]/g, '') || 0);
    return {
      key: index === 0 ? 'full' : `opt-${index}`,
      label: labels[index] || `Option ${index + 1}`,
      unitPrice: Number.isFinite(num) ? num : 0,
      priceLabel: num > 0 ? `₹${part}` : part,
    };
  });
}

/**
 * Bundled copy of the restaurant menu. The live version comes from the backend
 * API (admin panel se editable); this copy is the offline fallback.
 */
export const FALLBACK_MENU = fallbackMenu as Menu;

const DEFAULT_API_URL =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? 'https://namaste-darbar-api.onrender.com'
    : 'http://localhost:4000';

export const API_BASE_URL = (
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() || DEFAULT_API_URL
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
