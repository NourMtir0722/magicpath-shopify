import type { Product } from '@/store/store';
import csvRaw from './products.csv?raw';

// --- Image references -----------------------------------------------------
// Curated, on-brand cosmetic photos (verified URLs). The CSV references these
// by key (coverKey) so the data file stays readable. Reused for cover/hero
// surfaces and as the non-AI fallback, so the app never shows unrelated stock.
export const IMG: Record<string, string> = {
  vitaminC: 'https://images.pexels.com/photos/29675497/pexels-photo-29675497.jpeg?auto=compress&cs=tinysrgb&w=600',
  noir: 'https://images.pexels.com/photos/33820353/pexels-photo-33820353.jpeg?auto=compress&cs=tinysrgb&w=600',
  bloom: 'https://images.pexels.com/photos/1190829/pexels-photo-1190829.jpeg?auto=compress&cs=tinysrgb&w=600',
  gilded: 'https://images.pexels.com/photos/12402362/pexels-photo-12402362.jpeg?auto=compress&cs=tinysrgb&w=600',
  amber: 'https://images.pexels.com/photos/30970929/pexels-photo-30970929.jpeg?auto=compress&cs=tinysrgb&w=600',
  dreamDew: 'https://storage.googleapis.com/storage.magicpath.ai/component-assets/419929868923441152/419932719007535104/ec2ca6b099e3cad02d78dc34d83409d5ceada80b2084125860d34fe7949a6292.png',
  productSet: 'https://storage.googleapis.com/storage.magicpath.ai/component-assets/419929868923441152/419932719007535104/31a469acb156501901b187b095b344f505df18dd6f3cd5ae03ac88e8118d4603.png',
  sunnyShield: 'https://storage.googleapis.com/storage.magicpath.ai/component-assets/419929868923441152/419932719007535104/98b3aba768d86a09dc695a2b9f07065d7edf2f6da146dac7d98c355fc1d0d0e2.png',
};

export const COVER_POOL: string[] = [
  IMG.vitaminC, IMG.noir, IMG.bloom, IMG.gilded, IMG.amber, IMG.dreamDew, IMG.productSet, IMG.sunnyShield,
];

// --- CSV → seed products --------------------------------------------------
// Product catalog data is mocked (not part of this feature). The CSV is the
// single source of truth for the demo store, including the sales/performance
// signals the AI Product Coach uses to flag under-performing listings:
//   views / orders → conversion rate → "Low conversion"
//   galleryCount vs photoTarget       → "Weak photos"

interface ProductRow {
  id: string;
  name: string;
  sku: string;
  productStatus: Product['productStatus'];
  photoTarget: number;
  galleryCount: number;
  coverKey: string;
  price: number;
  views: number;
  orders: number;
}

function parseCsv(raw: string): ProductRow[] {
  const lines = raw.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
  const header = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(',').map((c) => c.trim());
    const get = (key: string) => cells[header.indexOf(key)] ?? '';
    return {
      id: get('id'),
      name: get('name'),
      sku: get('sku'),
      productStatus: get('productStatus') as Product['productStatus'],
      photoTarget: Number(get('photoTarget')),
      galleryCount: Number(get('galleryCount')),
      coverKey: get('coverKey'),
      price: Number(get('price')),
      views: Number(get('views')),
      orders: Number(get('orders')),
    };
  });
}

// Fill a gallery with `count` image URLs (gallery[0] is the thumbnail; length
// drives the derived photo count/status).
const fillGallery = (count: number, url: string): string[] => Array.from({ length: count }, () => url);

export const SEED_PRODUCTS: Product[] = parseCsv(csvRaw).map((row) => ({
  id: row.id,
  name: row.name,
  sku: row.sku,
  productStatus: row.productStatus,
  photoTarget: row.photoTarget,
  gallery: fillGallery(row.galleryCount, IMG[row.coverKey] ?? COVER_POOL[0]),
  price: row.price,
  views: row.views,
  orders: row.orders,
}));
