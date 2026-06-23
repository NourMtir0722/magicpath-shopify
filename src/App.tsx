import { useState, type ReactNode } from 'react';
import { AdminShell } from './components/AdminShell';
import { ProductCatalog } from './components/ProductCatalog';
import ShootSchedulerBoard from './components/ShootSchedulerBoard';
import { ProductMoodBoardSurface } from './components/ProductMoodBoardSurface';
import { AnalysisSidebar } from './components/AnalysisSidebar';
import { CoachOrb } from './components/CoachOrb';
import { CoachPanel } from './components/CoachPanel';
import { CoachTakeover } from './components/CoachTakeover';
import { useShots, useProducts, useAppActions, useFlaggedProducts, getCoachInsight, productCoverImage } from './store/store';

type MainTab = 'products' | 'todo';
type Target = { id: string; name: string };
type View = { kind: 'list' } | { kind: 'board'; product: Target };
type Analysis = { productId: string; phase: 'analyzing' | 'results' };

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('products');
  const [view, setView] = useState<View>({ kind: 'list' });
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [coachOpen, setCoachOpen] = useState(false);
  const [takeover, setTakeover] = useState(false);

  const shots = useShots();
  const products = useProducts();
  const { analyzeProduct, addAllShots } = useAppActions();
  const flagged = useFlaggedProducts();
  const healthyCount = products.filter(
    (p) => p.productStatus !== 'Archived' && !getCoachInsight(p).flagged,
  ).length;
  const todoCount = shots.filter((s) => s.inPipeline && s.state === 'To shoot').length;

  const tabs: { id: MainTab; label: string; count: number | null }[] = [
    { id: 'products', label: 'Products', count: null },
    { id: 'todo', label: 'To-do', count: todoCount },
  ];

  const openBoard = (product: Target) => {
    setAnalysis(null);
    setView({ kind: 'board', product });
  };

  // Click "Analyze" → open the right sidebar in its analyzing phase, run the
  // real analysis, then switch to results (keeping a minimum animation time so
  // the glow doesn't flash by).
  const startAnalyze = (product: Target) => {
    setCoachOpen(false);
    setView({ kind: 'list' });
    setActiveTab('products');
    setAnalysis({ productId: product.id, phase: 'analyzing' });
    const minAnimation = new Promise((resolve) => window.setTimeout(resolve, 1600));
    Promise.all([analyzeProduct(product.id), minAnimation]).then(() => {
      setAnalysis((a) => (a && a.productId === product.id ? { ...a, phase: 'results' } : a));
    });
  };

  const bulkAnalyze = (ids: string[]) => {
    Promise.all(ids.map((id) => analyzeProduct(id).then(() => addAllShots(id))));
    setActiveTab('todo');
  };

  // The agentic takeover: coach drives the catalog itself. Reset to the product
  // list so the cursor has the Analyze buttons to fly to, then hand off.
  const startTakeover = () => {
    setCoachOpen(false);
    setAnalysis(null);
    setView({ kind: 'list' });
    setActiveTab('products');
    setTakeover(true);
  };

  const tabBar = (
    <div
      className="flex items-center gap-1 border-b px-6"
      style={{ background: '#FFFFFF', borderColor: '#E3E3E3' }}
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-1.5 px-3 py-3 text-[13px] transition-colors cursor-pointer border-b-2"
            style={{
              color: active ? '#303030' : '#616161',
              fontWeight: active ? 650 : 550,
              borderColor: active ? '#303030' : 'transparent',
            }}
          >
            {tab.label}
            {tab.count !== null && tab.count > 0 ? (
              <span
                className="inline-flex items-center"
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  backgroundColor: '#F1F1F1',
                  color: '#616161',
                  borderRadius: 8,
                  padding: '1px 7px',
                }}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );

  let content: ReactNode;
  if (view.kind === 'board') {
    content = (
      <ProductMoodBoardSurface
        key={view.product.id}
        productId={view.product.id}
        productName={view.product.name}
        onClose={() => setView({ kind: 'list' })}
      />
    );
  } else if (activeTab === 'products') {
    content = (
      <ProductCatalog
        onOpenBoard={openBoard}
        onAnalyze={startAnalyze}
        onBulkAnalyze={bulkAnalyze}
      />
    );
  } else {
    content = <ShootSchedulerBoard onOpenBoard={openBoard} />;
  }

  // The mood board carries its own header, so the Products/To-do tab bar is
  // hidden while it is open.
  const showTabBar = view.kind === 'list';

  const analysisProduct = analysis ? products.find((p) => p.id === analysis.productId) : undefined;
  const analysisInsight = analysisProduct ? getCoachInsight(analysisProduct) : undefined;
  const sidebar =
    analysis && analysisProduct ? (
      <AnalysisSidebar
        key={analysisProduct.id}
        productId={analysisProduct.id}
        productName={analysisProduct.name}
        photoCount={analysisProduct.gallery.length}
        photoTarget={analysisProduct.photoTarget}
        imageSrc={analysisProduct.gallery[0] ?? productCoverImage(analysisProduct.id)}
        lostSalesEstimate={analysisInsight?.flagged ? analysisInsight.lostSalesEstimate : 0}
        phase={analysis.phase}
        onClose={() => setAnalysis(null)}
        onOpenBoard={() => openBoard({ id: analysisProduct.id, name: analysisProduct.name })}
      />
    ) : undefined;

  return (
    <>
      <AdminShell
        tabBar={showTabBar ? tabBar : undefined}
        rightSidebar={sidebar}
        rightSidebarOpen={Boolean(sidebar)}
      >
        {content}
      </AdminShell>

      {coachOpen ? (
        <CoachPanel
          flagged={flagged}
          healthyCount={healthyCount}
          onClose={() => setCoachOpen(false)}
          onAnalyze={startAnalyze}
          onTakeover={startTakeover}
        />
      ) : null}

      {takeover ? (
        <CoachTakeover
          targets={flagged.map((f) => ({ id: f.product.id, name: f.product.name }))}
          onDone={() => {
            setTakeover(false);
            setActiveTab('todo');
          }}
        />
      ) : (
        <CoachOrb
          insightCount={flagged.length}
          active={coachOpen}
          onClick={() => setCoachOpen((o) => !o)}
        />
      )}
    </>
  );
}
