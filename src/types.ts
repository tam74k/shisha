export type SpecItem = { label: string; value: string };
export type VariantGroup = { label: string; options: string[] };

export type Product = {
  id: number;
  kind: 'shop' | 'delivery' | 'head' | 'addon';
  category?: string;
  name: string;
  price: number;
  old_price?: number | null;
  stock: number;
  strength?: string | null;
  image?: string | null;
  description?: string | null;
  specs?: SpecItem[];
  variants?: VariantGroup[];
  color?: string | null;
  badge?: string | null;
  rating?: number;
  rating_count?: number;
};

export type Review = {
  id: number;
  product_id: number;
  author: string;
  rating: number;
  comment: string;
  created: string;
};

export type CartEntry = {
  product: Product;
  qty: number;
  options?: Record<string, string>;
};

export type Zone = {
  id: number;
  name: string;
  ship_fee: number;
  min_order: number;
  eta: string;
  active?: number;
};

export type Rig = {
  flavor: Product;
  head: Product;
  addons: Product[];
  hours: number;
};

export type ShishaUnit = {
  id: number;
  code: string;
  name: string;
  branch_id: number;
  branch_name?: string;
  status: 'ready' | 'with_customer' | 'in_shop';
  current_order_id?: number | null;
  order_code?: string | null;
  assigned_at?: string | null;
  notes?: string | null;
  customer_name?: string | null;
  order_phone?: string | null;
  order_address?: string | null;
  order_status?: string | null;
  rental_hours?: number | null;
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  received: 'تم الاستلام',
  preparing: 'قيد التحضير',
  on_the_way: 'في الطريق',
  delivered: 'تم التسليم',
  returned: 'تم الاسترجاع',
  cancelled: 'ملغي',
};

export const UNIT_STATUS_LABEL: Record<string, string> = {
  ready: 'جاهزة للخروج',
  with_customer: 'لدى عميل',
  in_shop: 'في المحل (تجهيز)',
};
