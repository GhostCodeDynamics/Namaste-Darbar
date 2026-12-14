export interface RestaurantService {
  id: string;
  label: string;
  note?: string;
}

export interface GuestReview {
  id: string;
  quote: string;
  source: string;
  highlight: string;
}

export interface WhyChooseItem {
  number: string;
  title: string;
  description: string;
  iconName: 'utensils' | 'sparkles' | 'scale' | 'clock' | 'users' | 'wallet';
}

export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  title: string;
  category: 'Biryani & Mains' | 'Starters & Snacks' | 'Dining Ambience' | 'Family Feast';
  caption: string;
  isIllustrative: boolean;
}

export const RESTAURANT_INFO = {
  brandName: 'NAMASTE DARBAR',
  logoUrl: '/assets/brand/namaste-darbar-emblem.png',
  tagline: 'Taste the Royal Flavors of India.',
  officialSubtitle: 'A Complete Family Restaurant',
  category: 'A Complete Family Restaurant & Fast Food',
  address: 'Tarapur Main Market, In front of Shiv Market, Tarapur, Bihar 813221, India',
  shortLocation: 'Tarapur, Munger, Bihar',
  landmark: 'In front of Shiv Market, Tarapur Main Market',
  phoneDisplay: '+91 91109 67991',
  phoneHref: 'tel:+919110967991',
  whatsappNumber: '919110967991',
  instagramUrl: 'https://www.instagram.com/namastedarbar/',
  instagramHandle: '@namastedarbar',
  googleRating: 4.8,
  googleReviewCount: 76,
  priceRange: '₹200–₹400',
  priceRangeLabel: '₹200–₹400 per person',
  operatingHours: '10:00 AM – 10:00 PM',
  operatingDays: 'Monday – Sunday',
  hoursNote: 'Listed daily hours — please call ahead on festival days to confirm.',
  googleMapsSearchQuery: 'Namaste Darbar, Tarapur Main Market, In front of Shiv Market, Tarapur, Bihar 813221, India',
  googleMapsFallbackUrl:
    'https://www.google.com/maps/search/?api=1&query=Namaste+Darbar+Tarapur+Main+Market+In+front+of+Shiv+Market+Tarapur+Bihar+813221',
  googleDirectionsFallbackUrl:
    'https://www.google.com/maps/dir/?api=1&destination=Namaste+Darbar+Tarapur+Main+Market+In+front+of+Shiv+Market+Tarapur+Bihar+813221',
  googleReviewsUrl:
    'https://www.google.com/maps/search/?api=1&query=Namaste+Darbar+Tarapur+Bihar+reviews',
};

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${RESTAURANT_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP_MESSAGES = {
  general:
    'Hello Namaste Darbar! I found your website and would like to enquire about dining and availability today.',
  menuEnquiry:
    "Hello Namaste Darbar! Could you please share today's menu and current prices for dine-in / takeaway?",
  dishEnquiry: (dishName: string) =>
    `Hello Namaste Darbar! I would like to enquire about "${dishName}" — is it available today, and what is the current price?`,
  reservation: (details: {
    name: string;
    phone: string;
    date: string;
    time: string;
    guests: string;
    specialRequest: string;
  }) => {
    const lines = [
      'Hello Namaste Darbar, I would like to request a table reservation:',
      `• Name: ${details.name}`,
      `• Phone: ${details.phone}`,
      `• Date: ${details.date}`,
      `• Preferred Time: ${details.time}`,
      `• Number of Guests: ${details.guests}`,
    ];
    if (details.specialRequest.trim()) {
      lines.push(`• Special Request: ${details.specialRequest.trim()}`);
    }
    lines.push('', 'Please confirm table availability. Thank you!');
    return lines.join('\n');
  },
  foodOrder: (details: {
    orderId?: string;
    customerName: string;
    phone: string;
    orderType: 'dine-in' | 'takeaway' | 'delivery';
    tableOrAddress: string;
    date: string;
    time: string;
    specialRequest: string;
    totalAmount: number;
    items: {
      name: string;
      variant?: string;
      priceLabel: string;
      quantity: number;
      lineTotal: number;
    }[];
  }) => {
    const typeLabel =
      details.orderType === 'dine-in'
        ? 'Dine-In'
        : details.orderType === 'takeaway'
          ? 'Takeaway'
          : 'Home Delivery';
    const lines = [
      'Hello Namaste Darbar! I would like to place a food order:',
      ...(details.orderId ? [`• Order ID: ${details.orderId}`] : []),
      `• Name: ${details.customerName}`,
      `• Phone: ${details.phone}`,
      `• Order Type: ${typeLabel}${details.tableOrAddress.trim() ? ` (${details.tableOrAddress.trim()})` : ''}`,
      `• Date & Time: ${details.date} · ${details.time}`,
      '',
      '*Ordered Items:*',
      ...details.items.map(
        (item) =>
          `• ${item.quantity}× ${item.name}${item.variant ? ` (${item.variant})` : ''} @ ${item.priceLabel} = ${
            item.lineTotal > 0 ? `₹${item.lineTotal}` : item.priceLabel
          }`,
      ),
      '',
      `*Total Amount: ₹${details.totalAmount}*`,
    ];
    if (details.specialRequest.trim()) {
      lines.push(`• Special Request: ${details.specialRequest.trim()}`);
    }
    lines.push('', 'Please confirm my order. Thank you!');
    return lines.join('\n');
  },
};

export const RESTAURANT_SERVICES: RestaurantService[] = [
  { id: 'dine-in', label: 'Dine-in', note: 'Comfortable family seating' },
  { id: 'takeaway', label: 'Takeaway', note: 'Freshly packed parcels' },
  { id: 'delivery', label: 'Delivery', note: 'Local Tarapur availability' },
  { id: 'outdoor', label: 'Outdoor Seating', note: 'Call to check availability' },
  { id: 'family', label: 'Family Dining', note: 'Welcoming space for groups' },
  { id: 'meetups', label: 'Meetups & Events', note: 'Community gatherings & celebrations' },
];

export const COMMUNITY_HIGHLIGHTS = [
  {
    id: 'shubharambh-meetup',
    role: 'Host Venue · Sept 2026',
    title: 'Shubharambh Creator Meetup',
    detail: 'Hosted local creators and organizers at Namaste Darbar, Tarapur Main Market.',
  },
  {
    id: 'shubharambh-sponsor',
    role: 'Proud Sponsor · Oct 2026',
    title: 'Shubharambh Dandiya Event',
    detail: 'Official community sponsor celebrating local culture, music, and togetherness.',
  },
];

export const WHY_CHOOSE_ITEMS: WhyChooseItem[] = [
  {
    number: '01',
    title: 'Delicious, Flavorful Food',
    description:
      'Known locally for aromatic biryani, satisfying rolls, and freshly prepared Indian dishes crafted for authentic, comforting taste.',
    iconName: 'utensils',
  },
  {
    number: '02',
    title: 'Welcoming Atmosphere',
    description:
      'A clean, warm, and inviting setting in Tarapur Main Market where families, friends, and travelers feel immediately at ease.',
    iconName: 'sparkles',
  },
  {
    number: '03',
    title: 'Generous Portions',
    description:
      'Guests consistently note hearty, well-balanced serving sizes that deliver genuine satisfaction for every rupee spent.',
    iconName: 'scale',
  },
  {
    number: '04',
    title: 'Polite Staff & Quick Service',
    description:
      'Attentive, courteous hospitality and prompt kitchen turnaround so your meal arrives hot without unnecessary waiting.',
    iconName: 'clock',
  },
  {
    number: '05',
    title: 'Family-Friendly Dining',
    description:
      'Thoughtfully suited for multi-generational family dinners, casual evening snacks, and weekend gatherings in Tarapur.',
    iconName: 'users',
  },
  {
    number: '06',
    title: 'Reasonable Pricing',
    description:
      'Accessible dining at ₹200–₹400 per person — bringing a royal Indian dining experience within comfortable everyday reach.',
    iconName: 'wallet',
  },
];

// Strictly using ONLY the verified guest review examples provided in the brief.
// No fabricated names, profile images, or invented testimonials.
export const VERIFIED_REVIEWS: GuestReview[] = [
  {
    id: 'review-1',
    quote: 'The staff was polite and service was quick.',
    source: 'Google Guest Review',
    highlight: 'Hospitality & Service',
  },
  {
    id: 'review-2',
    quote: 'The portion size was also good for the price.',
    source: 'Google Guest Review',
    highlight: 'Value & Portions',
  },
  {
    id: 'review-3',
    quote: 'Will recommend to visit this place to get a taste of home made foods.',
    source: 'Google Guest Review',
    highlight: 'Authentic Taste',
  },
];

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: 'gallery-biryani',
    src: '/assets/aistudio/image_19f25069.png',
    alt: 'Real photograph of Namaste Darbar Handi Biryani topped with boiled eggs, caramelized onions, and fresh coriander alongside raita and gravy',
    title: 'Signature Handi Biryani',
    category: 'Biryani & Mains',
    caption: 'Real dish served at Namaste Darbar — aromatic handi biryani garnished with boiled eggs, crisp birista, fresh coriander, gravy, and raita.',
    isIllustrative: false,
  },
  {
    id: 'gallery-interior',
    src: '/src/assets/images/about_royal_family_table_1796570582228.jpg',
    alt: 'Warm Indian family restaurant dining table with handi biryani, copper curry bowls, garlic naan, and carved wooden jaali lighting',
    title: 'Royal Family Dining Ambience',
    category: 'Dining Ambience',
    caption: 'Warm hospitality and comfortable seating designed for unhurried family meals and gatherings.',
    isIllustrative: true,
  },
  {
    id: 'gallery-starters',
    src: '/src/assets/images/dish_tandoori_starters_1796569029905.jpg',
    alt: 'Tandoori paneer tikka and spiced kebabs on a hammered copper platter with mint chutney',
    title: 'Chargrilled Starters & Kebabs',
    category: 'Starters & Snacks',
    caption: 'Smoky tandoori starters paired with fresh coriander-mint chutney and crisp pickled onions.',
    isIllustrative: true,
  },
  {
    id: 'gallery-curry',
    src: '/src/assets/images/dish_butter_curry_naan_1796569030639.jpg',
    alt: 'Rich Indian curry in a copper kadhai beside blistered garlic butter naan',
    title: 'Rich Curries & Warm Naan',
    category: 'Biryani & Mains',
    caption: 'Velvety North Indian gravies served piping hot with freshly baked tandoori breads.',
    isIllustrative: true,
  },
  {
    id: 'gallery-rolls',
    src: '/src/assets/images/dish_street_rolls_momos_1796569030773.jpg',
    alt: 'Golden Indian kathi rolls and steamed momos with chili-garlic chutney',
    title: 'Rolls, Momos & Quick Bites',
    category: 'Starters & Snacks',
    caption: 'Tarapur favorites — flaky wraps, steamed momos, and vibrant evening snacks made to order.',
    isIllustrative: true,
  },
  {
    id: 'gallery-feast',
    src: '/src/assets/images/gallery_family_feast_1796569030895.jpg',
    alt: 'Abundant Indian family feast table with biryani, curries, breads, and sweets',
    title: 'Together Around the Darbar Table',
    category: 'Family Feast',
    caption: 'Generous portions crafted for sharing across family celebrations and everyday dinners.',
    isIllustrative: true,
  },
];

export const HERO_IMAGE = '/src/assets/images/hero_royal_biryani_1796569031265.jpg';
export const ABOUT_IMAGE = '/src/assets/images/about_royal_family_table_1796570582228.jpg';
