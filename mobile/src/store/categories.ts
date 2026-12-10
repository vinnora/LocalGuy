import type { IconName } from '../theme';
import type { CategoryId, NewsTopic } from './types';

export interface Category {
  id: CategoryId;
  label: string;
  short: string;
  icon: IconName;
  fg: string;
  bg: string;
}

export const CATEGORIES: Category[] = [
  { id: 'food', label: 'Food & snacks', short: 'Food', icon: 'fast-food-outline', fg: '#A5342A', bg: '#F9DDD8' },
  { id: 'stays', label: 'Stays', short: 'Stays', icon: 'bed-outline', fg: '#2F4E8C', bg: '#DEE6F6' },
  { id: 'shops', label: 'Shops', short: 'Shops', icon: 'bag-handle-outline', fg: '#8C2F6B', bg: '#F5DDEB' },
  { id: 'transport', label: 'Stations & transport', short: 'Stations', icon: 'train-outline', fg: '#2F5A60', bg: '#DAE9EA' },
  { id: 'medical', label: 'Medical shops', short: 'Medical', icon: 'medkit-outline', fg: '#B23A22', bg: '#FBE1D9' },
  { id: 'services', label: 'Services & repairs', short: 'Services', icon: 'construct-outline', fg: '#9A4A1F', bg: '#F8E3D3' },
  { id: 'events', label: 'Events', short: 'Events', icon: 'calendar-outline', fg: '#3F3A8C', bg: '#E3E1F7' },
  { id: 'tips', label: 'Local tips', short: 'Tips', icon: 'bulb-outline', fg: '#7A5512', bg: '#F4E7C8' },
];

export const cat = (id: CategoryId): Category => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export interface Subcategory {
  id: string;
  label: string;
  /** Extra search words, e.g. "panipuri" finds Chaat. */
  keywords?: string;
  /** Listed by Local Guy only (stations etc.), not by business owners. */
  publicOnly?: boolean;
}

/** Detailed business categories. Community-only topics (tips) have none. */
export const SUBCATEGORIES: Partial<Record<CategoryId, Subcategory[]>> = {
  food: [
    { id: 'chaat', label: 'Chaat & street food', keywords: 'panipuri pani puri golgappa bhel masala puri' },
    { id: 'biryani', label: 'Biryani' },
    { id: 'tiffin', label: 'Tiffin & South Indian', keywords: 'idli dosa vada pongal meals' },
    { id: 'cafe', label: 'Cafés & filter coffee', keywords: 'coffee tea' },
    { id: 'bakery', label: 'Bakery & sweets', keywords: 'cake sweets mithai' },
    { id: 'restaurant', label: 'Restaurants' },
    { id: 'homefood', label: 'Home food', keywords: 'home cooked meals' },
  ],
  stays: [
    { id: 'lodge', label: 'Lodges', keywords: 'budget rooms' },
    { id: 'homestay', label: 'Homestays' },
    { id: 'hotel', label: 'Hotels' },
    { id: 'pg', label: 'PG & hostels', keywords: 'paying guest hostel' },
    { id: 'serviced', label: 'Service apartments' },
  ],
  shops: [
    { id: 'clothing', label: 'Clothing & sarees', keywords: 'saree dress textiles' },
    { id: 'grocery', label: 'Grocery & supermarket', keywords: 'provisions vegetables' },
    { id: 'electronics', label: 'Electronics & mobiles' },
    { id: 'jewellery', label: 'Jewellery', keywords: 'gold silver' },
    { id: 'hardware', label: 'Hardware & paints' },
    { id: 'books', label: 'Books & stationery' },
  ],
  transport: [
    { id: 'railway', label: 'Railway stations', keywords: 'train station', publicOnly: true },
    { id: 'metro', label: 'Metro stations', keywords: 'cmrl', publicOnly: true },
    { id: 'bus', label: 'Bus stands', keywords: 'mtc bus terminus', publicOnly: true },
    { id: 'autotaxi', label: 'Auto & taxi stands', keywords: 'cab' },
    { id: 'rental', label: 'Car & bike rentals' },
  ],
  medical: [
    { id: 'pharmacy24', label: '24-hour pharmacies', keywords: 'medical shop night chemist' },
    { id: 'pharmacy', label: 'Pharmacies', keywords: 'medical shop chemist' },
    { id: 'clinic', label: 'Clinics & doctors' },
    { id: 'lab', label: 'Diagnostic labs', keywords: 'blood test scan' },
    { id: 'hospital', label: 'Hospitals' },
    { id: 'dental', label: 'Dental' },
    { id: 'optical', label: 'Opticals', keywords: 'spectacles glasses' },
  ],
  services: [
    { id: 'repair', label: 'Mobile & laptop repair', keywords: 'phone screen' },
    { id: 'tailor', label: 'Tailoring', keywords: 'alteration stitching' },
    { id: 'salon', label: 'Salon & beauty', keywords: 'haircut parlour' },
    { id: 'electrician', label: 'Electricians' },
    { id: 'plumber', label: 'Plumbers' },
    { id: 'laundry', label: 'Laundry & ironing' },
    { id: 'movers', label: 'Packers & movers' },
  ],
  events: [
    { id: 'venue', label: 'Halls & venues', keywords: 'marriage hall mandapam' },
    { id: 'organiser', label: 'Event organisers', keywords: 'decorators catering' },
  ],
};

export const subcatsOf = (id: CategoryId): Subcategory[] => SUBCATEGORIES[id] ?? [];

export const subcat = (category: CategoryId, id?: string): Subcategory | undefined =>
  id ? subcatsOf(category).find((s) => s.id === id) : undefined;

/** Categories a business can register under. */
export const ownerSubcatsOf = (id: CategoryId): Subcategory[] => subcatsOf(id).filter((s) => !s.publicOnly);
export const BUSINESS_CATEGORIES = CATEGORIES.filter((c) => ownerSubcatsOf(c.id).length > 0);

/** Chennai launch areas with approximate centre coordinates. */
export const CHENNAI_AREAS: { name: string; lat: number; lng: number }[] = [
  { name: 'Ambattur', lat: 13.1143, lng: 80.1548 },
  { name: 'Anna Nagar', lat: 13.085, lng: 80.2101 },
  { name: 'T. Nagar', lat: 13.0418, lng: 80.2341 },
  { name: 'Egmore', lat: 13.0732, lng: 80.2609 },
  { name: 'Mylapore', lat: 13.0368, lng: 80.2676 },
  { name: 'Adyar', lat: 13.0012, lng: 80.2565 },
  { name: 'Guindy', lat: 13.0067, lng: 80.2206 },
  { name: 'Velachery', lat: 12.9791, lng: 80.2209 },
  { name: 'Porur', lat: 13.0382, lng: 80.1565 },
  { name: 'Avadi', lat: 13.1067, lng: 80.097 },
  { name: 'Chromepet', lat: 12.9516, lng: 80.1462 },
  { name: 'Tambaram', lat: 12.9249, lng: 80.1 },
];

export const REVIEW_DAYS = 3;

export const NEWS_TOPICS: Record<NewsTopic, { label: string; icon: IconName; fg: string; bg: string }> = {
  civic: { label: 'Civic', icon: 'business-outline', fg: '#2F4E8C', bg: '#DEE6F6' },
  traffic: { label: 'Traffic', icon: 'car-outline', fg: '#9A4A1F', bg: '#F8E3D3' },
  weather: { label: 'Weather', icon: 'rainy-outline', fg: '#2F5A60', bg: '#DAE9EA' },
  utilities: { label: 'Power & water', icon: 'flash-outline', fg: '#7A5512', bg: '#F4E7C8' },
  events: { label: 'Events', icon: 'calendar-outline', fg: '#3F3A8C', bg: '#E3E1F7' },
  health: { label: 'Health', icon: 'medkit-outline', fg: '#B23A22', bg: '#FBE1D9' },
};
