import * as React from 'react';
import { SEED_PRODUCTS, IMG, COVER_POOL } from '@/data/products';

// --- Fixed vocabulary (do not change these strings) ---
export type PhotoStatus = 'Needs photos' | 'In progress' | 'Looks good';
export type ProductStatus = 'Active' | 'Draft' | 'Archived';
export type ShotState = 'To shoot' | 'Shooting' | 'Done';
export type ShotSource = 'upload' | 'ai';

// --- Entities ---
export interface Product {
  id: string;
  name: string;
  sku: string;
  gallery: string[];
  productStatus: ProductStatus;
  photoTarget: number;
  // --- Mocked sales/performance signals (seeded from products.csv) ---
  // Not part of the coach feature itself — they stand in for real Shopify
  // analytics so the coach can spot products that are losing sales.
  price: number;
  views: number; // storefront views, trailing 30 days
  orders: number; // orders, trailing 30 days
}

export interface Shot {
  id: string;
  productId: string;
  title: string;
  reason: string;
  stat: string;
  state: ShotState;
  image: string | null;
  source: ShotSource | null;
  // True for shots produced by Analyze (AI recommendations of what's missing).
  recommended: boolean;
  // The analyzer-authored text-to-image prompt for generating this shot.
  prompt: string | null;
  // A recommendation starts uncommitted (both false). The merchant can send it
  // to the mood board (`onBoard`) and/or the To-do pipeline (`inPipeline`).
  onBoard: boolean;
  inPipeline: boolean;
}

// Result of analyzing a product's existing photos.
export interface ProductAnalysis {
  verdict: string;
  score: number | null;
  issues: string[];
  source: 'ai' | 'fallback';
  analyzedAt: number;
}

// --- Derived selectors (never stored) ---
export function getPhotoStatus(product: Product): PhotoStatus {
  const count = product.gallery.length;
  if (count === 0) return 'Needs photos';
  if (count < product.photoTarget) return 'In progress';
  return 'Looks good';
}

export function getGalleryCount(product: Product): number {
  return product.gallery.length;
}

// --- AI Product Coach: flop detection ------------------------------------
// The coach proactively flags listings that are losing sales *because of weak
// photography*. A product is flagged when it both converts below benchmark
// (with enough traffic to be meaningful) AND has a thin photo set. The
// lost-sales estimate ranks the opportunities so the biggest wins surface
// first. These thresholds are demo-tuned against products.csv.
export const CONV_BENCHMARK = 0.02; // 2% — a healthy listing conversion rate
const MIN_VIEWS = 300; // need enough traffic before "low conversion" is real

export type CoachSeverity = 'high' | 'medium' | 'low';

export interface CoachInsight {
  flagged: boolean;
  reasons: string[]; // e.g. ['Low conversion', 'Weak photos']
  conversionRate: number; // orders / views
  lostSalesEstimate: number; // estimated $ left on the table per month
  severity: CoachSeverity;
}

export function getCoachInsight(product: Product): CoachInsight {
  const conversionRate = product.views > 0 ? product.orders / product.views : 0;
  const weakPhotos = product.gallery.length < product.photoTarget;
  const lowConversion = product.views >= MIN_VIEWS && conversionRate < CONV_BENCHMARK;
  const flagged = lowConversion && weakPhotos;

  const reasons: string[] = [];
  if (lowConversion) reasons.push('Low conversion');
  if (weakPhotos) reasons.push('Weak photos');

  const lostSalesEstimate = flagged
    ? Math.round((CONV_BENCHMARK - conversionRate) * product.views * product.price)
    : 0;
  const severity: CoachSeverity =
    lostSalesEstimate > 700 ? 'high' : lostSalesEstimate > 400 ? 'medium' : 'low';

  return { flagged, reasons, conversionRate, lostSalesEstimate, severity };
}

// Image references (IMG map + COVER_POOL) live in the data module alongside
// the CSV seed they belong to. Re-exported here is unnecessary; we just use
// them for the cover/fallback helpers below.
const img = IMG;

const hashString = (value: string): number => {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
};

// A stable cosmetic cover image for a product.
export function productCoverImage(productId: string): string {
  return COVER_POOL[hashString(productId) % COVER_POOL.length];
}

// A stable cosmetic image for a specific shot (used only as the non-AI fallback).
export function shotImageFor(productId: string, shotTitle: string, _source: ShotSource): string {
  return COVER_POOL[hashString(`${productId}-${shotTitle}`) % COVER_POOL.length];
}

// Seed products (the beauty catalog) are loaded from products.csv via the data
// module; see src/data/products.ts.

// --- Seed shots ---
// Hyaluronic Glow Serum (product '1') carries a full shot plan, ordered to match
// the mood board layout: Label close-up, Clean hero, Texture detail, Routine set.
// A few shots on other products populate the kanban's Shooting/Done columns.
const SEED_SHOTS_RAW: Omit<Shot, 'onBoard' | 'inPipeline' | 'recommended' | 'prompt'>[] = [
  {
    id: 'shot-1',
    productId: '1',
    title: 'Label close-up',
    reason: 'Shows the name, ingredient callouts, and pump clearly for shoppers scanning the listing.',
    stat: 'To shoot',
    state: 'To shoot',
    image: 'https://picsum.photos/seed/glow-label/240/240',
    source: null,
  },
  {
    id: 'shot-2',
    productId: '1',
    title: 'Clean hero',
    reason: 'A front-facing product shot gives the listing a clear first image.',
    stat: 'Live',
    state: 'Done',
    image: img.dreamDew,
    source: 'upload',
  },
  {
    id: 'shot-3',
    productId: '1',
    title: 'Texture detail',
    reason: 'Foam, gel, or water drops make the product benefit easier to understand.',
    stat: 'To shoot',
    state: 'To shoot',
    image: 'https://picsum.photos/seed/glow-texture/240/240',
    source: null,
  },
  {
    id: 'shot-4',
    productId: '1',
    title: 'Routine set',
    reason: 'Shows how this product fits with the rest of the skincare line.',
    stat: 'Live',
    state: 'Done',
    image: img.sunnyShield,
    source: 'ai',
  },
  {
    id: 'shot-5',
    productId: '2',
    title: 'Back view',
    reason: 'Highlights the ingredient list and usage directions for shoppers.',
    stat: 'Shot',
    state: 'Shooting',
    image: 'https://picsum.photos/seed/vitc-back/240/240',
    source: null,
  },
  {
    id: 'shot-6',
    productId: '8',
    title: 'Detail shot',
    reason: 'A close crop of the texture or finish builds buyer confidence.',
    stat: 'Shot',
    state: 'Shooting',
    image: 'https://picsum.photos/seed/gilded-detail/240/240',
    source: null,
  },
  {
    id: 'shot-7',
    productId: '4',
    title: 'Lifestyle',
    reason: 'Shows the product in a real setting so shoppers can picture it.',
    stat: 'Live',
    state: 'Done',
    image: img.productSet,
    source: 'upload',
  },
];

// Seed shots are already committed to both the board and the pipeline, and are
// captured work — not AI recommendations.
const SEED_SHOTS: Shot[] = SEED_SHOTS_RAW.map((s) => ({
  ...s,
  recommended: false,
  prompt: null,
  onBoard: true,
  inPipeline: true,
}));

// --- Analyze fallback plan ---
// Used for products with no analyzable photos (cold start) or if the AI
// analyzer is unreachable. The real plan comes from /api/analyze.
interface PlanItem {
  title: string;
  reason: string;
  prompt: string;
}
const SHOT_PLAN: PlanItem[] = [
  {
    title: 'Clean hero',
    reason: 'A front-facing product shot gives the listing a clear, scannable first image.',
    prompt: 'Front-facing studio hero shot of the product on a seamless soft-white background, soft diffused top lighting, subtle reflection, centered composition, photorealistic, high resolution.',
  },
  {
    title: 'Label close-up',
    reason: 'Shows the name, ingredient callouts, and pump clearly for shoppers comparing options.',
    prompt: 'Macro close-up of the product label and packaging details, sharp focus on the text, soft even lighting, shallow depth of field, photorealistic.',
  },
  {
    title: 'Texture detail',
    reason: 'Foam, gel, or water drops make the product benefit easier to understand.',
    prompt: 'Extreme close-up of the product texture (gel, cream, or droplets) with visible sheen and detail, soft lighting, clean background, photorealistic.',
  },
  {
    title: 'Lifestyle',
    reason: 'Shows the product in a real setting so shoppers can picture it on their shelf.',
    prompt: 'Lifestyle scene of the product on a bright bathroom vanity with natural light, fresh botanicals, soft shadows, aspirational and clean, photorealistic.',
  },
];

// --- Inputs ---
export interface NewProductInput {
  name: string;
  sku: string;
  productStatus: ProductStatus;
  photoTarget: number;
}

// --- Context ---
interface AppStoreValue {
  products: Product[];
  shots: Shot[];
  analyses: Record<string, ProductAnalysis>;
  addProduct: (input: NewProductInput) => string;
  deleteProduct: (id: string) => void;
  deleteProducts: (ids: string[]) => void;
  archiveProduct: (id: string) => void;
  archiveProducts: (ids: string[]) => void;
  analyzeProduct: (productId: string) => Promise<void>;
  addShotToBoard: (shotId: string) => void;
  addShotToPipeline: (shotId: string) => void;
  addAllShots: (productId: string) => void;
  fillShotImage: (shotId: string, source: ShotSource, image: string) => void;
  setShotState: (shotId: string, state: ShotState) => void;
  markShotDone: (shotId: string) => void;
  addImageToGallery: (productId: string, url: string) => void;
  applyCoachHero: (productId: string, url: string) => void;
}

const AppStoreContext = React.createContext<AppStoreValue | null>(null);

let idCounter = 1000;
const nextId = () => `${++idCounter}`;

// --- Local persistence (demo) -------------------------------------------
// No backend needed for the pitch: products, shots and analyses are mirrored
// to localStorage so a page refresh doesn't reset the demo. Bump the version
// suffix whenever the seed data shape changes to invalidate stale caches.
const STORAGE_KEY = 'apc-store-v3';

interface PersistedState {
  products: Product[];
  shots: Shot[];
  analyses: Record<string, ProductAnalysis>;
}

function loadPersisted(): PersistedState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.shots)) return null;
    return {
      products: parsed.products,
      shots: parsed.shots,
      analyses: parsed.analyses ?? {},
    };
  } catch {
    return null;
  }
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const persisted = React.useMemo(() => {
    const data = loadPersisted();
    if (data) {
      // Keep the id generator ahead of any persisted, user-created products.
      for (const p of data.products) {
        const n = Number(p.id);
        if (Number.isFinite(n) && n >= idCounter) idCounter = n + 1;
      }
    }
    return data;
  }, []);

  const [products, setProducts] = React.useState<Product[]>(persisted?.products ?? SEED_PRODUCTS);
  const [shots, setShots] = React.useState<Shot[]>(persisted?.shots ?? SEED_SHOTS);
  const [analyses, setAnalyses] = React.useState<Record<string, ProductAnalysis>>(persisted?.analyses ?? {});

  // Persist on every data change (cheap JSON write, errors ignored).
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ products, shots, analyses }));
    } catch {
      // Ignore quota / serialization errors — persistence is best-effort.
    }
  }, [products, shots, analyses]);
  // Keep a live ref to products so the async analyzer reads current galleries
  // without being re-created on every product change.
  const productsRef = React.useRef(products);
  React.useEffect(() => {
    productsRef.current = products;
  }, [products]);
  // Guards against duplicate / concurrent analyze calls for the same product.
  const analyzingRef = React.useRef<Record<string, boolean>>({});

  const addProduct = React.useCallback((input: NewProductInput): string => {
    const id = nextId();
    setProducts((prev) => [
      {
        id,
        name: input.name.trim(),
        sku: input.sku.trim(),
        gallery: [],
        productStatus: input.productStatus,
        photoTarget: input.photoTarget,
        // New products have no sales history yet — not enough signal to flag.
        price: 0,
        views: 0,
        orders: 0,
      },
      ...prev,
    ]);
    return id;
  }, []);

  const deleteProducts = React.useCallback((ids: string[]) => {
    const set = new Set(ids);
    setProducts((prev) => prev.filter((p) => !set.has(p.id)));
    setShots((prev) => prev.filter((s) => !set.has(s.productId)));
  }, []);

  const deleteProduct = React.useCallback((id: string) => deleteProducts([id]), [deleteProducts]);

  const archiveProducts = React.useCallback((ids: string[]) => {
    const set = new Set(ids);
    setProducts((prev) => prev.map((p) => (set.has(p.id) ? { ...p, productStatus: 'Archived' } : p)));
  }, []);

  const archiveProduct = React.useCallback((id: string) => archiveProducts([id]), [archiveProducts]);

  // Analyze the product's real photos via /api/analyze (fal vision router) and
  // seed the recommended shots as *uncommitted* recommendations. Falls back to
  // a standard plan for products with no analyzable photos or if the API is
  // unreachable. Idempotent per product.
  const analyzeProduct = React.useCallback(async (productId: string): Promise<void> => {
    if (analyzingRef.current[productId]) return;
    analyzingRef.current[productId] = true;
    try {
      const product = productsRef.current.find((p) => p.id === productId);

      const applyPlan = (
        recs: { title: string; reason: string; prompt?: string }[],
        analysis: ProductAnalysis,
      ) => {
        setShots((prev) => {
          if (prev.some((s) => s.productId === productId && s.recommended)) return prev;
          const plan: Shot[] = recs.map((r) => ({
            id: `shot-${productId}-${nextId()}`,
            productId,
            title: r.title,
            reason: r.reason,
            prompt: r.prompt ?? null,
            stat: 'To shoot',
            state: 'To shoot' as ShotState,
            image: null,
            source: null,
            recommended: true,
            onBoard: false,
            inPipeline: false,
          }));
          return [...prev, ...plan];
        });
        setAnalyses((prev) => ({ ...prev, [productId]: analysis }));
      };

      // Already analyzed → nothing to do.
      if (analyses[productId] || shots.some((s) => s.productId === productId && s.recommended)) {
        return;
      }

      const imageUrls = Array.from(
        new Set((product?.gallery ?? []).filter((u) => /^https?:\/\//.test(u))),
      ).slice(0, 4);

      // Cold start: no analyzable photos → standard plan, no API call.
      if (imageUrls.length === 0) {
        applyPlan(SHOT_PLAN, {
          verdict: `No photos yet — start with the ${product?.photoTarget ?? 5} core shots below.`,
          score: 0,
          issues: [],
          source: 'fallback',
          analyzedAt: Date.now(),
        });
        return;
      }

      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productName: product?.name, photoTarget: product?.photoTarget, imageUrls }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const recs =
          Array.isArray(data.recommendedShots) && data.recommendedShots.length
            ? data.recommendedShots
            : SHOT_PLAN;
        applyPlan(recs, {
          verdict: typeof data.verdict === 'string' ? data.verdict : 'Analysis complete.',
          score: typeof data.score === 'number' ? data.score : null,
          issues: Array.isArray(data.issues) ? data.issues.map(String) : [],
          source: 'ai',
          analyzedAt: Date.now(),
        });
      } catch {
        // No backend / provider error → keep the flow working with the plan.
        applyPlan(SHOT_PLAN, {
          verdict: 'Showing the standard shot plan (AI analyzer not reachable in this environment).',
          score: null,
          issues: [],
          source: 'fallback',
          analyzedAt: Date.now(),
        });
      }
    } finally {
      analyzingRef.current[productId] = false;
    }
  }, [analyses, shots]);

  const addShotToBoard = React.useCallback((shotId: string) => {
    setShots((prev) => prev.map((s) => (s.id === shotId ? { ...s, onBoard: true } : s)));
  }, []);

  const addShotToPipeline = React.useCallback((shotId: string) => {
    setShots((prev) =>
      prev.map((s) => (s.id === shotId ? { ...s, inPipeline: true, state: s.state === 'Done' ? s.state : 'To shoot' } : s)),
    );
  }, []);

  const addAllShots = React.useCallback((productId: string) => {
    setShots((prev) =>
      prev.map((s) =>
        s.productId === productId && s.recommended ? { ...s, onBoard: true, inPipeline: true } : s,
      ),
    );
  }, []);

  // The merchant uploaded or AI-generated an image for a shot on the mood board.
  const fillShotImage = React.useCallback((shotId: string, source: ShotSource, image: string) => {
    setShots((prev) => prev.map((s) => (s.id === shotId ? { ...s, image, source, onBoard: true } : s)));
  }, []);

  const setShotState = React.useCallback((shotId: string, state: ShotState) => {
    setShots((prev) => prev.map((s) => (s.id === shotId ? { ...s, state } : s)));
  }, []);

  const markShotDone = React.useCallback((shotId: string) => {
    setShots((prev) => prev.map((s) => (s.id === shotId ? { ...s, state: 'Done' } : s)));
  }, []);

  const addImageToGallery = React.useCallback((productId: string, url: string) => {
    setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, gallery: [...p.gallery, url] } : p)));
  }, []);

  // Used by the agentic takeover: makes the coach's new hero the listing's lead
  // image and brings the gallery up to its photo target, so the product clears
  // the "weak photos" flag and visibly flips from red to green.
  const applyCoachHero = React.useCallback((productId: string, url: string) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const target = Math.max(p.photoTarget, p.gallery.length + 1);
        return { ...p, gallery: Array.from({ length: target }, () => url) };
      }),
    );
  }, []);

  const value = React.useMemo<AppStoreValue>(
    () => ({
      products,
      shots,
      analyses,
      addProduct,
      deleteProduct,
      deleteProducts,
      archiveProduct,
      archiveProducts,
      analyzeProduct,
      addShotToBoard,
      addShotToPipeline,
      addAllShots,
      fillShotImage,
      setShotState,
      markShotDone,
      addImageToGallery,
      applyCoachHero,
    }),
    [products, shots, analyses, addProduct, deleteProduct, deleteProducts, archiveProduct, archiveProducts, analyzeProduct, addShotToBoard, addShotToPipeline, addAllShots, fillShotImage, setShotState, markShotDone, addImageToGallery, applyCoachHero],
  );
  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = React.useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used within an AppStoreProvider');
  return ctx;
}

// Convenience selectors
export function useProducts(): Product[] {
  return useAppStore().products;
}

export function useShots(): Shot[] {
  return useAppStore().shots;
}

export interface FlaggedProduct {
  product: Product;
  insight: CoachInsight;
}

// Active products the coach has flagged as losing sales to weak photos,
// ranked by lost-sales opportunity (biggest first). Drives the orb badge and
// the Coach Home list.
export function useFlaggedProducts(): FlaggedProduct[] {
  const { products } = useAppStore();
  return React.useMemo(
    () =>
      products
        .filter((p) => p.productStatus !== 'Archived')
        .map((product) => ({ product, insight: getCoachInsight(product) }))
        .filter((entry) => entry.insight.flagged)
        .sort((a, b) => b.insight.lostSalesEstimate - a.insight.lostSalesEstimate),
    [products],
  );
}

export function useShotsForProduct(productId: string): Shot[] {
  const { shots } = useAppStore();
  return React.useMemo(() => shots.filter((s) => s.productId === productId), [shots, productId]);
}

// Recommendation shots (produced by Analyze) for a product — what the analysis
// sidebar lists as tasks.
export function useRecommendedShotsForProduct(productId: string): Shot[] {
  const { shots } = useAppStore();
  return React.useMemo(
    () => shots.filter((s) => s.productId === productId && s.recommended),
    [shots, productId],
  );
}

// The stored analysis (verdict, score, issues) for a product, if analyzed.
export function useProductAnalysis(productId: string): ProductAnalysis | undefined {
  return useAppStore().analyses[productId];
}

export interface AppActions {
  addProduct: AppStoreValue['addProduct'];
  deleteProduct: AppStoreValue['deleteProduct'];
  deleteProducts: AppStoreValue['deleteProducts'];
  archiveProduct: AppStoreValue['archiveProduct'];
  archiveProducts: AppStoreValue['archiveProducts'];
  analyzeProduct: AppStoreValue['analyzeProduct'];
  addShotToBoard: AppStoreValue['addShotToBoard'];
  addShotToPipeline: AppStoreValue['addShotToPipeline'];
  addAllShots: AppStoreValue['addAllShots'];
  fillShotImage: AppStoreValue['fillShotImage'];
  setShotState: AppStoreValue['setShotState'];
  markShotDone: AppStoreValue['markShotDone'];
  addImageToGallery: AppStoreValue['addImageToGallery'];
  applyCoachHero: AppStoreValue['applyCoachHero'];
}

export function useAppActions(): AppActions {
  const { addProduct, deleteProduct, deleteProducts, archiveProduct, archiveProducts, analyzeProduct, addShotToBoard, addShotToPipeline, addAllShots, fillShotImage, setShotState, markShotDone, addImageToGallery, applyCoachHero } = useAppStore();
  return { addProduct, deleteProduct, deleteProducts, archiveProduct, archiveProducts, analyzeProduct, addShotToBoard, addShotToPipeline, addAllShots, fillShotImage, setShotState, markShotDone, addImageToGallery, applyCoachHero };
}
