export type MenuCategory =
  | 'All'
  | 'Biryani'
  | 'Rolls & Snacks'
  | 'Starters & Kebabs'
  | 'Main Course'
  | 'Chinese'
  | 'Indian Breads'
  | 'Beverages & Desserts';

export type DietaryType = 'veg' | 'non-veg' | 'veg-nonveg';

export interface MenuItem {
  id: string;
  name: string;
  category: Exclude<MenuCategory, 'All'>;
  description: string;
  /**
   * Editable price placeholder — itemized rupee prices are not published online.
   * Replace null with the verified rupee amount (e.g., "₹180") once confirmed with management.
   */
  price: string | null;
  dietary: DietaryType;
  featured?: boolean;
  image?: string;
  isPlaceholderEntry: boolean;
}

export const MENU_CATEGORIES: MenuCategory[] = [
  'All',
  'Biryani',
  'Rolls & Snacks',
  'Starters & Kebabs',
  'Main Course',
  'Chinese',
  'Indian Breads',
  'Beverages & Desserts',
];

/**
 * Centralized Menu Configuration for NAMASTE DARBAR.
 * Categories reflect offerings noted in local public listings (Biryani, Rolls, Momos,
 * Snacks, Chinese/Rice, Main Course/Kebabs). Exact itemized prices are intentionally left
 * as editable placeholders so no unverified pricing is presented as confirmed.
 */
export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'chicken-dum-biryani',
    name: 'Aromatic Chicken & Egg Handi Biryani',
    category: 'Biryani',
    description:
      'Fragrant basmati rice served hot in a handi with spiced chicken, boiled egg, caramelized onions, fresh coriander, gravy, and cooling raita.',
    price: null,
    dietary: 'non-veg',
    featured: true,
    image: '/assets/aistudio/image_19f25069.png',
    isPlaceholderEntry: true,
  },
  {
    id: 'veg-handi-biryani',
    name: 'Subz Dum Biryani',
    category: 'Biryani',
    description:
      'Long-grain saffron-kissed basmati rice cooked with seasonal vegetables, aromatic garam masala, and fresh mint.',
    price: null,
    dietary: 'veg',
    featured: true,
    image: '/src/assets/images/gallery_family_feast_1796569030895.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'chicken-kathi-roll',
    name: 'Spiced Chicken & Egg Roll',
    category: 'Rolls & Snacks',
    description:
      'Crisp layered paratha rolled hot with spiced chicken or egg filling, crunchy onions, lemon juice, and house chutneys.',
    price: null,
    dietary: 'non-veg',
    featured: true,
    image: '/src/assets/images/dish_street_rolls_momos_1796569030773.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'steamed-momos',
    name: 'Steamed Momos & Street Chaat',
    category: 'Rolls & Snacks',
    description:
      'Freshly steamed dumplings and popular fast-food evening snacks served hot with tangy chili-garlic chutney.',
    price: null,
    dietary: 'veg-nonveg',
    featured: true,
    image: '/src/assets/images/dish_street_rolls_momos_1796569030773.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'paneer-tikka-kebab',
    name: 'Tandoori Paneer Tikka',
    category: 'Starters & Kebabs',
    description:
      'Cubes of fresh cottage cheese marinated in spiced yogurt and roasted until smoky with bell peppers and onions.',
    price: null,
    dietary: 'veg',
    featured: true,
    image: '/src/assets/images/dish_tandoori_starters_1796569029905.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'darbar-seekh-kebabs',
    name: 'Spiced Kebabs Platter',
    category: 'Starters & Kebabs',
    description:
      'Succulent chargrilled kebabs seasoned with traditional Indian aromatics and served alongside green mint chutney.',
    price: null,
    dietary: 'non-veg',
    featured: false,
    image: '/src/assets/images/dish_tandoori_starters_1796569029905.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'butter-chicken-handi',
    name: 'Butter Chicken',
    category: 'Main Course',
    description:
      'Classic North Indian tomato-butter gravy simmered with tender roasted chicken pieces and finished with cream.',
    price: null,
    dietary: 'non-veg',
    featured: true,
    image: '/src/assets/images/dish_butter_curry_naan_1796569030639.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'paneer-kadhai-main',
    name: 'Kadhai Paneer & Home-Style Curries',
    category: 'Main Course',
    description:
      'Wholesome, richly spiced vegetarian gravies prepared fresh to order for comforting family dining.',
    price: null,
    dietary: 'veg',
    featured: false,
    image: '/src/assets/images/dish_butter_curry_naan_1796569030639.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'chole-bhature',
    name: 'Chole Bhature Platter',
    category: 'Main Course',
    description:
      'Hearty spiced chickpea curry paired with crisp, golden puffed bhature and pickled accompaniments.',
    price: null,
    dietary: 'veg',
    featured: false,
    isPlaceholderEntry: true,
  },
  {
    id: 'indo-chinese-rice-noodles',
    name: 'Wok-Tossed Fried Rice & Noodles',
    category: 'Chinese',
    description:
      'Popular Indo-Chinese chicken and veg fried rice and chowmein tossed over high flame with crisp vegetables and sauces.',
    price: null,
    dietary: 'veg-nonveg',
    featured: false,
    isPlaceholderEntry: true,
  },
  {
    id: 'chilli-manchurian',
    name: 'Chilli Paneer / Chicken Chilli',
    category: 'Chinese',
    description:
      'Bold, savory Indo-Chinese starter and side dish glazed in soy, garlic, green chili, and crisp capsicum.',
    price: null,
    dietary: 'veg-nonveg',
    featured: false,
    isPlaceholderEntry: true,
  },
  {
    id: 'butter-garlic-naan',
    name: 'Butter & Garlic Tandoori Naan',
    category: 'Indian Breads',
    description:
      'Soft, blistered clay-oven breads brushed with melted butter and fresh coriander to scoop up rich curries.',
    price: null,
    dietary: 'veg',
    featured: false,
    image: '/src/assets/images/dish_butter_curry_naan_1796569030639.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'tawa-roti-paratha',
    name: 'Tandoori Roti & Lachha Paratha',
    category: 'Indian Breads',
    description:
      'Freshly baked whole-wheat rotis and flaky layered parathas served warm straight to your table.',
    price: null,
    dietary: 'veg',
    featured: false,
    isPlaceholderEntry: true,
  },
  {
    id: 'refreshing-beverages',
    name: 'Lassi, Masala Chai & Cold Drinks',
    category: 'Beverages & Desserts',
    description:
      'Cooling traditional sweet lassi, freshly brewed masala tea, and chilled beverages to pair with your meal.',
    price: null,
    dietary: 'veg',
    featured: false,
    image: '/src/assets/images/gallery_family_feast_1796569030895.jpg',
    isPlaceholderEntry: true,
  },
  {
    id: 'classic-indian-desserts',
    name: 'Warm Gulab Jamun & Seasonal Sweets',
    category: 'Beverages & Desserts',
    description:
      'Traditional Indian sweet endings — ask our staff for the freshly available dessert selection of the day.',
    price: null,
    dietary: 'veg',
    featured: false,
    isPlaceholderEntry: true,
  },
];
