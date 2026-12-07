// store/savedStore.ts
// مخزن موحّد للمفضلة والمقارنة (localStorage) — لحفظ لقطة خفيفة من المنتج
// حتى تعمل الصفحات دون استعلام لكل زائر. الأسعار النهائية تُحتسب في السيرفر
// عند إتمام الطلب، لذا لا يُعتمد على السعر المحفوظ في الدفع.
'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SavedProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  sale_price?: number | null;
  currency: string;
  image_url?: string | null;
  brand?: string | null;
  category?: string | null;
  sku?: string | null;
  stock_status?: string | null;
};

type SavedState = {
  favorites: SavedProduct[];
  compare: SavedProduct[];
  toggleFavorite: (product: SavedProduct) => boolean;
  removeFavorite: (id: string) => void;
  clearFavorites: () => void;
  toggleCompare: (product: SavedProduct) => 'added' | 'removed' | 'full';
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  isFavorite: (id: string) => boolean;
  isComparing: (id: string) => boolean;
};

const MAX_COMPARE = 4;

function toSaved(product: SavedProduct): SavedProduct {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: Number(product.price) || 0,
    sale_price: product.sale_price ?? null,
    currency: product.currency || 'EGP',
    image_url: product.image_url ?? null,
    brand: product.brand ?? null,
    category: product.category ?? null,
    sku: product.sku ?? null,
    stock_status: product.stock_status ?? null,
  };
}

export const useSavedStore = create<SavedState>()(
  persist(
    (set, get) => ({
      favorites: [],
      compare: [],

      toggleFavorite: (product) => {
        const item = toSaved(product);
        const exists = get().favorites.some((p) => p.id === item.id);
        set((state) => ({
          favorites: exists
            ? state.favorites.filter((p) => p.id !== item.id)
            : [item, ...state.favorites].slice(0, 60),
        }));
        return !exists;
      },

      removeFavorite: (id) => set((state) => ({ favorites: state.favorites.filter((p) => p.id !== id) })),
      clearFavorites: () => set({ favorites: [] }),

      toggleCompare: (product) => {
        const item = toSaved(product);
        if (get().compare.some((p) => p.id === item.id)) {
          set((state) => ({ compare: state.compare.filter((p) => p.id !== item.id) }));
          return 'removed';
        }
        if (get().compare.length >= MAX_COMPARE) return 'full';
        set((state) => ({ compare: [...state.compare, item] }));
        return 'added';
      },

      removeCompare: (id) => set((state) => ({ compare: state.compare.filter((p) => p.id !== id) })),
      clearCompare: () => set({ compare: [] }),

      isFavorite: (id) => get().favorites.some((p) => p.id === id),
      isComparing: (id) => get().compare.some((p) => p.id === id),
    }),
    { name: 'aqua-saved-v1' }
  )
);

export { MAX_COMPARE };
