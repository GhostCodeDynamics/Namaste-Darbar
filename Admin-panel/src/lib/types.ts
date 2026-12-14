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

export interface UploadedImage {
  url: string;
  fileId: string;
  thumbnailUrl?: string;
  name?: string;
  width?: number | null;
  height?: number | null;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  caption: string;
  url: string;
  fileId: string;
  width?: number | null;
  height?: number | null;
  order?: number;
  createdAt: string;
}

export interface QrLink {
  slug: string;
  label: string;
  target: string;
  scans: number;
  qrUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  lastScanAt?: string;
}

export type BookingStatus = 'new' | 'confirmed' | 'seated' | 'cancelled';

export interface Booking {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  notes: string;
  status: BookingStatus;
  source?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Settings {
  restaurantName: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  googleReviewUrl: string;
  menuPdfUrl: string;
  address: string;
}

export type OrderStatus = 'new' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type OrderType = 'dine-in' | 'takeaway' | 'delivery';

export interface OrderItem {
  itemId?: string;
  name: string;
  variant?: string;
  unitPrice: number;
  priceLabel: string;
  quantity: number;
  lineTotal: number;
}

export interface FoodOrder {
  id: string;
  customerName: string;
  phone: string;
  orderType: OrderType;
  tableOrAddress: string;
  date: string;
  time: string;
  specialRequest: string;
  items: OrderItem[];
  itemCount: number;
  totalAmount: number;
  status: OrderStatus;
  source?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Overview {
  categories: number;
  items: number;
  bookings: number;
  bookingsByStatus: Record<string, number>;
  orders?: number;
  ordersByStatus?: Record<string, number>;
  links: { slug: string; label: string; target: string; scans: number }[];
  galleryCount?: number;
  menuUpdatedAt?: string;
  dbMode?: 'mongodb' | 'json';
  imagekitConfigured?: boolean;
}
