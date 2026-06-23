import * as React from 'react';
import { Search, ArrowUpDown, MoreHorizontal, ChevronLeft, ChevronRight, ChevronRight as ChevronBreadcrumb, Check, AlertCircle, Image as ImageIcon, Camera, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useProducts, useAppActions, getPhotoStatus, type PhotoStatus, type ProductStatus as StoreProductStatus } from '@/store/store';

// --- Polaris Design System Tokens ---
// Derived from the provided brand style reference

const tokens = {
  colors: {
    bgPage: '#F1F1F1',
    bgSurface: '#FFFFFF',
    bgSurfaceHover: '#F7F7F7',
    bgSurfaceSelected: '#F1F1F1',
    bgFillBrand: '#303030',
    bgFillBrandHover: '#1A1A1A',
    border: '#E3E3E3',
    inputBorder: '#8A8A8A',
    text: '#303030',
    textSecondary: '#616161',
    textLink: '#005BD3',
    textSuccess: '#014B40',
    textAttention: '#4F4700',
    textCritical: '#C70A24',
    textInfo: '#003A5A',
    textMagic: '#5700D1',
    bgSuccess: '#AFFEBF',
    bgInfo: '#D5EBFF',
    bgAttention: '#FFEB78',
    bgNeutral: '#F1F1F1',
    bgCaution: '#FFF8DB',
    borderCaution: '#FFEB78',
    iconCaution: '#998A00',
    iconMagic: '#8051FF',
    icon: '#4A4A4A',
    iconSecondary: '#8A8A8A'
  },
  radius: {
    card: '12px',
    control: '8px',
    full: '9999px'
  },
  font: {
    family: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    sizeBody: '13px',
    sizeHeadingXl: '24px',
    weightRegular: '450',
    weightMedium: '550',
    weightSemibold: '650',
    weightBold: '700'
  }
};

// --- Types ---

type ProductStatus = 'Active' | 'Draft' | 'Archived';
type PhotoStage = PhotoStatus;

// Row shape derived from the shared store for rendering.
interface ProductRow {
  id: string;
  name: string;
  sku: string;
  status: ProductStatus;
  photoStage: PhotoStage;
  uploaded: number;
  total: number;
  image: string | null;
}

const TABS = ['All', 'Needs photos', 'Looks good'] as const;
const OVERFLOW_ACTIONS = ['Duplicate', 'Archive'] as const;

const SORT_OPTIONS = [
  { key: 'name', label: 'Name (A–Z)' },
  { key: 'photosAsc', label: 'Fewest photos' },
  { key: 'photosDesc', label: 'Most photos' },
] as const;
type SortKey = (typeof SORT_OPTIONS)[number]['key'];

// --- Sub-components ---

const StatusBadge = ({
  tone,
  children
}: {
  tone: ProductStatus;
  children: React.ReactNode;
}) => {
  const styles = {
    Active: {
      bg: tokens.colors.bgSuccess,
      text: tokens.colors.textSuccess
    },
    Draft: {
      bg: tokens.colors.bgNeutral,
      text: tokens.colors.textSecondary
    },
    Archived: {
      bg: tokens.colors.bgAttention,
      text: tokens.colors.textAttention
    }
  };
  const {
    bg,
    text
  } = styles[tone] || styles.Draft;
  return <span className="inline-flex items-center px-2 py-0.5" style={{
    backgroundColor: bg,
    color: text,
    fontSize: '12px',
    fontWeight: tokens.font.weightMedium,
    borderRadius: '8px'
  }}>
      {children}
    </span>;
};
const PolarisCheckbox = ({
  checked,
  onChange
}: {
  checked?: boolean;
  onChange?: () => void;
}) => <div onClick={onChange} className={cn("w-4 h-4 rounded border flex items-center justify-center cursor-pointer transition-colors", checked ? "bg-[#303030] border-[#303030]" : "bg-white border-[#8A8A8A]")}>
    {checked && <Check size={12} color="white" strokeWidth={3} />}
  </div>;
const PolarisButton = ({
  children,
  primary,
  icon: Icon,
  disabled,
  className,
  onClick
}: {
  children: React.ReactNode;
  primary?: boolean;
  icon?: React.ElementType;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
}) => <button onClick={onClick} disabled={disabled} className={cn("flex items-center gap-2 px-3 py-1.5 rounded-[8px] text-[13px] font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed", primary ? "bg-[#303030] text-white hover:bg-[#1A1A1A]" : "bg-white border border-[#E3E3E3] text-[#303030] hover:bg-[#F7F7F7] shadow-sm", className)}>
    {Icon && <Icon size={16} />}
    {children}
  </button>;
const IconButton = ({
  icon: Icon,
  onClick,
  className
}: {
  icon: React.ElementType;
  onClick?: () => void;
  className?: string;
}) => <button onClick={onClick} className={cn("p-1.5 rounded-[8px] hover:bg-[#F7F7F7] transition-colors cursor-pointer", className)}>
    <Icon size={20} color={tokens.colors.iconSecondary} />
  </button>;
const ActionListPopover = ({
  visible,
  onDuplicate,
  onArchive,
  onDelete
}: {
  visible: boolean;
  onDuplicate?: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
}) => {
  if (!visible) return null;
  const handlers: Record<(typeof OVERFLOW_ACTIONS)[number], (() => void) | undefined> = {
    Duplicate: onDuplicate,
    Archive: onArchive
  };
  return <div className="absolute right-0 top-10 w-40 bg-white border border-[#E3E3E3] rounded-[8px] shadow-[0px_4px_6px_-2px_rgba(26,26,26,0.20)] z-50 overflow-hidden" style={{
    fontSize: tokens.font.sizeBody
  }}>
      <div className="flex flex-col py-1 text-left">
        {OVERFLOW_ACTIONS.map(action => <button key={action} onClick={handlers[action]} className="px-4 py-2 text-left hover:bg-[#F7F7F7] text-[#303030] transition-colors cursor-pointer">
            {action}
          </button>)}
        <div className="h-px bg-[#E3E3E3] my-1" />
        <button onClick={onDelete} className="px-4 py-2 text-left hover:bg-[#F7F7F7] text-[#C70A24] transition-colors cursor-pointer font-medium">
          Delete
        </button>
      </div>
    </div>;
};

// --- Add product modal ---

const AddProductModal = ({
  onClose,
  onCreate
}: {
  onClose: () => void;
  onCreate: (input: { name: string; sku: string; productStatus: StoreProductStatus; photoTarget: number }) => void;
}) => {
  const [name, setName] = React.useState('');
  const [sku, setSku] = React.useState('');
  const [status, setStatus] = React.useState<StoreProductStatus>('Active');
  const [photoTarget, setPhotoTarget] = React.useState(5);
  const canSave = name.trim().length > 0 && sku.trim().length > 0;

  const submit = () => {
    if (!canSave) return;
    onCreate({ name, sku, productStatus: status, photoTarget });
    onClose();
  };

  const labelStyle: React.CSSProperties = {
    fontSize: '13px',
    fontWeight: 550,
    color: tokens.colors.text
  };
  const inputClass = 'w-full bg-[#FDFDFD] border border-[#8A8A8A] rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#005BD3] focus:border-transparent transition-all';

  return <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: 'rgba(26,26,26,0.45)' }} onClick={onClose}>
      <div className="w-full max-w-[440px] bg-white rounded-[14px] shadow-[0_8px_28px_-8px_rgba(26,26,26,0.35)] overflow-hidden" style={{ fontFamily: tokens.font.family }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E3E3E3]">
          <h2 className="text-[15px]" style={{ fontWeight: tokens.font.weightSemibold, color: tokens.colors.text }}>Add product</h2>
          <button onClick={onClose} className="p-1 rounded-[6px] hover:bg-[#F1F1F1] transition-colors cursor-pointer">
            <X size={18} color={tokens.colors.iconSecondary} />
          </button>
        </div>

        <div className="flex flex-col gap-4 px-5 py-5">
          <div className="flex flex-col gap-1.5">
            <label style={labelStyle}>Product name</label>
            <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Velvet Matte Lipstick" className={inputClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label style={labelStyle}>SKU</label>
            <input value={sku} onChange={e => setSku(e.target.value)} placeholder="e.g. VML-015" className={inputClass} />
          </div>
          <div className="flex gap-4">
            <div className="flex flex-col gap-1.5 flex-1">
              <label style={labelStyle}>Status</label>
              <select value={status} onChange={e => setStatus(e.target.value as StoreProductStatus)} className={inputClass}>
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5 w-[120px]">
              <label style={labelStyle}>Photo target</label>
              <input type="number" min={1} max={20} value={photoTarget} onChange={e => setPhotoTarget(Math.max(1, Number(e.target.value) || 1))} className={inputClass} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-[#E3E3E3] bg-[#FAFAFA]">
          <PolarisButton onClick={onClose}>Cancel</PolarisButton>
          <PolarisButton primary disabled={!canSave} onClick={submit}>Add product</PolarisButton>
        </div>
      </div>
    </div>;
};

// --- Main Page Component ---

export const ProductCatalog = ({
  onOpenBoard,
  onAnalyze,
  onBulkAnalyze
}: {
  onOpenBoard?: (product: {
    id: string;
    name: string;
  }) => void;
  onAnalyze?: (product: {
    id: string;
    name: string;
  }) => void;
  onBulkAnalyze?: (ids: string[]) => void;
} = {}) => {
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [activeTab, setActiveTab] = React.useState<string>('All');
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [sortKey, setSortKey] = React.useState<SortKey>('name');
  const [sortOpen, setSortOpen] = React.useState(false);

  const { addProduct, deleteProduct, deleteProducts, archiveProduct, archiveProducts } = useAppActions();

  // Read products from the shared store and derive the display fields.
  // Archived products drop out of the active catalog view.
  const storeProducts = useProducts().filter(p => p.productStatus !== 'Archived');
  const filteredByTab = storeProducts.filter(p => {
    if (activeTab === 'Needs photos') return getPhotoStatus(p) === 'Needs photos';
    if (activeTab === 'Looks good') return getPhotoStatus(p) === 'Looks good';
    return true;
  });
  const query = search.trim().toLowerCase();
  const filteredBySearch = query
    ? filteredByTab.filter(p => p.name.toLowerCase().includes(query) || p.sku.toLowerCase().includes(query))
    : filteredByTab;
  const sortedProducts = [...filteredBySearch].sort((a, b) => {
    if (sortKey === 'photosAsc') return a.gallery.length - b.gallery.length;
    if (sortKey === 'photosDesc') return b.gallery.length - a.gallery.length;
    return a.name.localeCompare(b.name);
  });
  const products: ProductRow[] = sortedProducts.map(p => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    status: p.productStatus,
    photoStage: getPhotoStatus(p),
    uploaded: p.gallery.length,
    total: p.photoTarget,
    image: p.gallery[0] ?? null
  }));
  const missingPhotosCount = storeProducts.filter(p => getPhotoStatus(p) === 'Needs photos').length;

  const clearSelection = () => setSelectedIds([]);
  const handleDuplicate = (id: string) => {
    const src = storeProducts.find(p => p.id === id);
    if (!src) return;
    addProduct({ name: `${src.name} (copy)`, sku: `${src.sku}-COPY`, productStatus: src.productStatus, photoTarget: src.photoTarget });
    setOpenMenuId(null);
  };
  const handleArchive = (id: string) => {
    archiveProduct(id);
    setSelectedIds(prev => prev.filter(i => i !== id));
    setOpenMenuId(null);
  };
  const handleDelete = (id: string) => {
    deleteProduct(id);
    setSelectedIds(prev => prev.filter(i => i !== id));
    setOpenMenuId(null);
  };
  const handleBulkArchive = () => {
    archiveProducts(selectedIds);
    clearSelection();
  };
  const handleBulkDelete = () => {
    deleteProducts(selectedIds);
    clearSelection();
  };
  const handleBulkAnalyze = () => {
    onBulkAnalyze?.(selectedIds);
    clearSelection();
  };

  const totalProducts = products.length;
  const rowsPerPage = 10;
  const totalPages = Math.ceil(totalProducts / rowsPerPage);
  const isFirstPage = currentPage === 1;
  const isLastPage = currentPage === totalPages;
  const firstItem = totalProducts === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const lastItem = Math.min(currentPage * rowsPerPage, totalProducts);
  const pageProducts = products.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };
  const isAllSelected = products.length > 0 && selectedIds.length === products.length;
  const toggleAll = () => {
    if (isAllSelected) setSelectedIds([]);else setSelectedIds(products.map(p => p.id));
  };
  const photoChipStyles: Record<PhotoStage, {
    bg: string;
    text: string;
  }> = {
    'Needs photos': {
      bg: tokens.colors.bgNeutral,
      text: tokens.colors.textSecondary
    },
    'In progress': {
      bg: tokens.colors.bgInfo,
      text: tokens.colors.textInfo
    },
    'Looks good': {
      bg: tokens.colors.bgSuccess,
      text: tokens.colors.textSuccess
    }
  };
  const handleImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    img.style.display = 'none';
    const fallback = img.parentElement?.nextElementSibling as HTMLElement | null;
    if (fallback) fallback.style.display = 'flex';
  };
  return <div className="min-h-screen w-full flex flex-col font-sans" style={{
    backgroundColor: tokens.colors.bgPage,
    fontFamily: tokens.font.family
  }}>
      {/* Top Header Section */}
      <header className="max-w-[1000px] mx-auto w-full px-4 pt-6 pb-4">
        <nav className="flex items-center gap-2 text-[12px] text-[#616161] mb-1">
          <span className="hover:underline cursor-pointer">Home</span>
          <ChevronBreadcrumb size={12} />
          <span>Products</span>
        </nav>
        <div className="flex justify-between items-center">
          <h1 className="text-[#303030]" style={{
          fontSize: tokens.font.sizeHeadingXl,
          fontWeight: tokens.font.weightBold,
          letterSpacing: '-0.2px'
        }}>
            Products
          </h1>
          <PolarisButton primary onClick={() => setAddOpen(true)}>Add product</PolarisButton>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1000px] mx-auto w-full px-4 pb-12 flex flex-col gap-4">
        {/* Warning Banner */}
        <div className="flex items-center gap-3 p-4" style={{
        backgroundColor: tokens.colors.bgCaution,
        border: `1px solid ${tokens.colors.borderCaution}`,
        borderRadius: tokens.radius.control
      }} role="status">
          <AlertCircle size={20} color={tokens.colors.iconCaution} className="shrink-0" />
          <p className="text-[13px]" style={{
          color: tokens.colors.textAttention,
          fontWeight: tokens.font.weightRegular
        }}>
            {missingPhotosCount} products are missing photos.
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white border border-[#E3E3E3] flex flex-col shadow-sm" style={{
        borderRadius: tokens.radius.card
      }}>
          {/* Tabs */}
          <div className="flex items-center border-b border-[#E3E3E3]">
            {TABS.map(tab => <button key={tab} onClick={() => { setActiveTab(tab); setCurrentPage(1); }} className={cn("px-4 py-3 text-[13px] font-medium transition-colors cursor-pointer border-b-2", activeTab === tab ? "text-[#303030] border-[#303030]" : "text-[#616161] border-transparent hover:text-[#303030]")}>
                {tab}
              </button>)}
          </div>

          {/* Search & Sort */}
          <div className="p-4 flex gap-4 items-center">
            <div className="relative flex-1">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8A8A]">
                <Search size={16} />
              </div>
              <input
                type="text"
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search products"
                className="w-full bg-[#FDFDFD] border border-[#8A8A8A] rounded-[8px] pl-10 pr-4 py-1.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#005BD3] focus:border-transparent transition-all"
              />
            </div>
            <div className="relative">
              <PolarisButton icon={ArrowUpDown} onClick={() => setSortOpen(o => !o)}>Sort</PolarisButton>
              {sortOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setSortOpen(false)} />
                  <div className="absolute right-0 top-10 w-48 bg-white border border-[#E3E3E3] rounded-[8px] shadow-[0px_4px_6px_-2px_rgba(26,26,26,0.20)] z-50 overflow-hidden py-1">
                    {SORT_OPTIONS.map(opt => (
                      <button
                        key={opt.key}
                        onClick={() => {
                          setSortKey(opt.key);
                          setSortOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left text-[13px] text-[#303030] hover:bg-[#F7F7F7] transition-colors cursor-pointer flex items-center justify-between"
                      >
                        {opt.label}
                        {sortKey === opt.key ? <Check size={14} color="#303030" /> : null}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && <div className="mx-4 mb-4 p-2 bg-[#1A1A1A] rounded-[8px] flex items-center justify-between animate-in fade-in slide-in-from-top-1 duration-200">
              <div className="flex items-center gap-3 pl-2">
                <span className="text-white text-[13px] font-medium">{selectedIds.length} selected</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleBulkAnalyze} className="flex items-center gap-1.5 px-3 py-1 text-white text-[13px] font-medium rounded-[8px] transition-colors cursor-pointer" style={{
              backgroundColor: tokens.colors.iconMagic
            }} onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#7126FF';
            }} onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = tokens.colors.iconMagic;
            }}>
                  <Sparkles size={14} color="#FFFFFF" />
                  Analyze photos
                </button>
                <button onClick={handleBulkArchive} className="px-3 py-1 text-white text-[13px] font-medium hover:bg-white/10 rounded-[4px] transition-colors cursor-pointer">
                  Archive
                </button>
                <button onClick={handleBulkDelete} className="px-3 py-1 text-[#C70A24] text-[13px] font-medium hover:bg-white/10 rounded-[4px] transition-colors cursor-pointer">
                  Delete
                </button>
              </div>
            </div>}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead className="bg-[#F7F7F7] border-b border-[#E3E3E3]">
                <tr>
                  <th className="p-3 pl-4 w-10">
                    <PolarisCheckbox checked={isAllSelected} onChange={toggleAll} />
                  </th>
                  <th className="p-3 text-[12px] font-semibold text-[#616161] uppercase tracking-tight">Product</th>
                  <th className="p-3 text-[12px] font-semibold text-[#616161] uppercase tracking-tight">Photos</th>
                  <th className="p-3 text-[12px] font-semibold text-[#616161] uppercase tracking-tight">Status</th>
                  <th className="p-3 pr-4 text-[12px] font-semibold text-[#616161] uppercase tracking-tight text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E3E3]">
                {pageProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12">
                      <div className="flex flex-col items-center justify-center gap-2 text-center">
                        <Camera size={24} color="#B5B5B5" />
                        <span className="text-[13px] text-[#616161]">
                          {query ? `No products match “${search.trim()}”` : 'No products here yet'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : null}
                {pageProducts.map(product => {
                const chip = photoChipStyles[product.photoStage];
                return <tr key={product.id} className={cn("transition-colors group", selectedIds.includes(product.id) ? "bg-[#F1F1F1]" : "hover:bg-[#F7F7F7]")}>
                    <td className="p-3 pl-4">
                      <PolarisCheckbox checked={selectedIds.includes(product.id)} onChange={() => toggleSelect(product.id)} />
                    </td>

                    {/* Product */}
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {product.image ? <React.Fragment>
                            <div className="w-10 h-10 rounded-[8px] shrink-0 overflow-hidden border border-[#E3E3E3]">
                              <img src={product.image} alt={product.name} onError={handleImgError} style={{
                            width: '40px',
                            height: '40px',
                            objectFit: 'cover',
                            borderRadius: '8px'
                          }} />
                            </div>
                            <div className="w-10 h-10 rounded-[8px] flex-col items-center justify-center shrink-0" style={{
                          display: 'none',
                          border: '1.5px dashed #CCCCCC',
                          backgroundColor: '#F7F7F7'
                        }}>
                              <Camera size={20} color="#CCCCCC" />
                              <span className="text-[10px] leading-none mt-0.5" style={{
                            color: '#B5B5B5'
                          }}>No photo</span>
                            </div>
                          </React.Fragment> : <div className="w-10 h-10 rounded-[8px] flex flex-col items-center justify-center shrink-0" style={{
                        border: '1.5px dashed #CCCCCC',
                        backgroundColor: '#F7F7F7'
                      }}>
                            <Camera size={20} color="#CCCCCC" />
                            <span className="text-[10px] leading-none mt-0.5" style={{
                          color: '#B5B5B5'
                        }}>No photo</span>
                          </div>}
                        <div className="flex flex-col">
                          <span className="text-[13px] font-medium text-[#303030]">{product.name}</span>
                          <span className="text-[12px] text-[#616161]">SKU: {product.sku}</span>
                        </div>
                      </div>
                    </td>

                    {/* Photos */}
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center px-2 py-0.5" style={{
                        backgroundColor: chip.bg,
                        color: chip.text,
                        fontSize: '13px',
                        fontWeight: tokens.font.weightMedium,
                        borderRadius: '8px'
                      }}>
                          {product.photoStage}
                        </span>
                        <span className="text-[12px] text-[#616161] tabular-nums">
                          {product.uploaded} / {product.total}
                        </span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="p-3">
                      <StatusBadge tone={product.status}>{product.status}</StatusBadge>
                    </td>

                    {/* Actions */}
                    <td className="p-3 pr-4 relative">
                      <div className="flex items-center justify-end gap-2">
                        {/* Analyze */}
                        <button data-analyze-id={product.id} onClick={() => onAnalyze?.({
                        id: product.id,
                        name: product.name
                      })} className="flex items-center gap-1.5 px-2 py-1 rounded-[6px] transition-colors cursor-pointer" style={{
                        backgroundColor: '#F8F7FF',
                        border: '1px solid #E4DEFF'
                      }} onMouseEnter={e => {
                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#E9E5FF';
                      }} onMouseLeave={e => {
                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#F8F7FF';
                      }}>
                          <Sparkles size={14} color={tokens.colors.iconMagic} />
                          <span className="text-[12px]" style={{
                          color: tokens.colors.textMagic,
                          fontWeight: tokens.font.weightMedium
                        }}>Analyze</span>
                        </button>

                        {/* Mood board */}
                        <button onClick={() => onOpenBoard?.({
                        id: product.id,
                        name: product.name
                      })} className="flex items-center gap-1.5 px-2 py-1 rounded-[6px] transition-colors cursor-pointer" style={{
                        backgroundColor: tokens.colors.bgSurfaceHover,
                        border: `1px solid ${tokens.colors.border}`
                      }} onMouseEnter={e => {
                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#F1F1F1';
                      }} onMouseLeave={e => {
                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = tokens.colors.bgSurfaceHover;
                      }}>
                          <ImageIcon size={16} color={tokens.colors.icon} />
                          <span className="text-[12px]" style={{
                          color: tokens.colors.text,
                          fontWeight: tokens.font.weightMedium
                        }}>Board</span>
                        </button>

                        {/* Overflow */}
                        <div className="relative">
                          <IconButton icon={MoreHorizontal} onClick={() => setOpenMenuId(prev => prev === product.id ? null : product.id)} />
                          <ActionListPopover visible={openMenuId === product.id} onDuplicate={() => handleDuplicate(product.id)} onArchive={() => handleArchive(product.id)} onDelete={() => handleDelete(product.id)} />
                        </div>
                      </div>
                    </td>
                  </tr>;
              })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <footer className="flex items-center justify-between" style={{
          borderTop: `1px solid ${tokens.colors.border}`,
          padding: '16px',
          backgroundColor: tokens.colors.bgSurface,
          borderRadius: '0 0 12px 12px'
        }}>
            <span style={{
            fontSize: '13px',
            color: tokens.colors.textSecondary,
            fontWeight: 450
          }}>
              {firstItem}&ndash;{lastItem} of {totalProducts} products
            </span>
            <div className="inline-flex items-center" style={{
            gap: '8px'
          }}>
              <button onClick={() => !isFirstPage && setCurrentPage(p => Math.max(1, p - 1))} disabled={isFirstPage} className="inline-flex items-center transition-colors" style={{
              gap: '4px',
              height: '32px',
              padding: '0 12px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 550,
              cursor: isFirstPage ? 'not-allowed' : 'pointer',
              backgroundColor: isFirstPage ? 'rgba(0,0,0,0.05)' : tokens.colors.bgSurface,
              color: isFirstPage ? '#B5B5B5' : tokens.colors.text,
              border: isFirstPage ? '1px solid #EBEBEB' : `1px solid ${tokens.colors.border}`
            }} onMouseEnter={e => {
              if (!isFirstPage) (e.currentTarget as HTMLButtonElement).style.backgroundColor = tokens.colors.bgSurfaceHover;
            }} onMouseLeave={e => {
              if (!isFirstPage) (e.currentTarget as HTMLButtonElement).style.backgroundColor = tokens.colors.bgSurface;
            }}>
                <ChevronLeft size={16} />
                Previous
              </button>
              <button onClick={() => !isLastPage && setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={isLastPage} className="inline-flex items-center transition-colors" style={{
              gap: '4px',
              height: '32px',
              padding: '0 12px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 550,
              cursor: isLastPage ? 'not-allowed' : 'pointer',
              backgroundColor: isLastPage ? 'rgba(0,0,0,0.05)' : tokens.colors.bgSurface,
              color: isLastPage ? '#B5B5B5' : tokens.colors.text,
              border: isLastPage ? '1px solid #EBEBEB' : `1px solid ${tokens.colors.border}`
            }} onMouseEnter={e => {
              if (!isLastPage) (e.currentTarget as HTMLButtonElement).style.backgroundColor = tokens.colors.bgSurfaceHover;
            }} onMouseLeave={e => {
              if (!isLastPage) (e.currentTarget as HTMLButtonElement).style.backgroundColor = tokens.colors.bgSurface;
            }}>
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </footer>
        </div>
      </main>

      {/* Click-away layer to dismiss the row overflow menu */}
      {openMenuId !== null && <div className="fixed inset-0 z-40" onClick={() => setOpenMenuId(null)} />}

      {addOpen && <AddProductModal onClose={() => setAddOpen(false)} onCreate={addProduct} />}
    </div>;
};