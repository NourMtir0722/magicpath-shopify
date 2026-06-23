import { useState, type CSSProperties } from 'react';
import { Sparkles, X, AlertTriangle, TrendingDown } from 'lucide-react';
import { BlockStack, Button, Card, ChoiceList, Divider, InlineStack, List, Text } from '@shopify/polaris';
import { AIGlowAnalyzer } from './AIGlowAnalyzer';
import { useRecommendedShotsForProduct, useProductAnalysis, useAppActions } from '@/store/store';

const T = {
  surface: '#FFFFFF',
  surfaceHover: '#F7F7F7',
  border: '#E3E3E3',
  text: '#303030',
  textMagic: '#5700D1',
  magic: '#8051FF',
  icon: '#4A4A4A',
};

// Score → tone color + plain-language descriptor for the ring.
function scoreLook(score: number): { color: string; label: string } {
  if (score >= 70) return { color: '#0C5132', label: 'Strong' };
  if (score >= 40) return { color: '#996A13', label: 'Needs work' };
  return { color: '#C70A24', label: 'Weak' };
}

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

/**
 * Right-hand panel opened when a merchant clicks "Analyze". Plays the glow
 * motion while analyzing, then shows the coach's report: a score, why it
 * matters for sales, what's wrong with the current photos, and the recommended
 * shots the merchant can send to their to-do list. Image generation happens
 * later on the mood board.
 */
export const AnalysisSidebar = ({
  productId,
  productName,
  photoCount,
  photoTarget,
  imageSrc,
  lostSalesEstimate,
  phase,
  onClose,
  onOpenBoard,
}: {
  productId: string;
  productName: string;
  photoCount: number;
  photoTarget: number;
  imageSrc?: string;
  lostSalesEstimate?: number;
  phase: 'analyzing' | 'results';
  onClose: () => void;
  onOpenBoard: () => void;
}) => {
  const shots = useRecommendedShotsForProduct(productId);
  const analysis = useProductAnalysis(productId);
  const { addShotToPipeline } = useAppActions();
  const [selected, setSelected] = useState<string[]>([]);

  const hasPhotos = photoCount > 0;
  const hasScore = typeof analysis?.score === 'number';
  const score = hasScore ? analysis!.score! : null;
  const look = score !== null ? scoreLook(score) : null;
  const flagged = (lostSalesEstimate ?? 0) > 0;

  const choices = shots.map((s) => ({
    label: s.title,
    value: s.id,
    helpText: s.inPipeline ? `${s.reason} · Already in to-do` : s.reason,
  }));

  const handleAddToTodo = () => {
    selected.forEach((id) => addShotToPipeline(id));
    setSelected([]);
  };

  return (
    <div className="apc-sidebar flex h-full w-full flex-col" style={{ background: T.surface }}>
      <style>{sidebarStyles}</style>

      {/* Header */}
      <div
        className="flex shrink-0 items-center justify-between px-4 py-3.5"
        style={{ borderBottom: `1px solid ${T.border}` }}
      >
        <div className="min-w-0">
          <div className="mb-0.5 flex items-center gap-1.5">
            <Sparkles size={14} color={T.magic} />
            <span style={{ fontSize: 11, fontWeight: 650, color: T.textMagic, letterSpacing: '0.2px' }}>
              AI PRODUCT ADVISOR
            </span>
          </div>
          <p className="truncate" style={{ margin: 0, fontSize: 14, fontWeight: 650, color: T.text }}>
            {productName}
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close analysis panel"
          className="flex shrink-0 cursor-pointer rounded-lg p-1.5"
          style={{ border: 'none', background: 'transparent' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = T.surfaceHover)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <X size={18} color={T.icon} />
        </button>
      </div>

      {phase === 'analyzing' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <AIGlowAnalyzer state="analyzing" imageSrc={imageSrc} label="Analyzing photos…" />
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto" style={{ padding: 16, background: '#F1F1F1' }}>
            <BlockStack gap="400">
              {/* Verdict + score */}
              <Card>
                <BlockStack gap="300">
                  <InlineStack gap="300" blockAlign="center" wrap={false}>
                    {look ? (
                      <div
                        className="apc-ring"
                        style={
                          {
                            '--p': Math.max(0, Math.min(100, score!)),
                            '--c': look.color,
                          } as CSSProperties
                        }
                      >
                        <span className="apc-ring__num" style={{ color: look.color }}>
                          {score}
                        </span>
                      </div>
                    ) : null}
                    <div style={{ minWidth: 0 }}>
                      <Text as="h3" variant="headingSm">
                        {hasPhotos ? `${photoCount} of ${photoTarget} shots` : 'No photos yet'}
                      </Text>
                      <Text as="p" tone="subdued" variant="bodySm">
                        {look ? `${look.label} photo health` : 'Photo plan ready'}
                      </Text>
                    </div>
                  </InlineStack>
                  <Text as="p" tone="subdued" variant="bodySm">
                    {analysis?.verdict ?? 'Add the recommended shots below to strengthen this listing.'}
                  </Text>
                </BlockStack>
              </Card>

              {/* Why it matters (coach link to sales) */}
              {flagged ? (
                <div className="apc-callout">
                  <TrendingDown size={18} color="#B98900" style={{ flexShrink: 0, marginTop: 1 }} />
                  <div>
                    <Text as="p" variant="bodySm" fontWeight="semibold">
                      Weak photos may be costing ~{money(lostSalesEstimate!)}/mo
                    </Text>
                    <Text as="p" variant="bodySm" tone="subdued">
                      This listing gets traffic but converts below benchmark. Stronger images are the fastest fix.
                    </Text>
                  </div>
                </div>
              ) : null}

              {/* What's wrong */}
              {analysis && analysis.issues.length > 0 ? (
                <Card>
                  <BlockStack gap="200">
                    <InlineStack gap="150" blockAlign="center">
                      <AlertTriangle size={15} color="#996A13" />
                      <Text as="h3" variant="headingSm">
                        What's holding these photos back
                      </Text>
                    </InlineStack>
                    <List type="bullet">
                      {analysis.issues.map((issue, i) => (
                        <List.Item key={i}>{issue}</List.Item>
                      ))}
                    </List>
                  </BlockStack>
                </Card>
              ) : null}

              {/* Recommended shots → assign to to-do */}
              <Card>
                <BlockStack gap="300">
                  <ChoiceList
                    allowMultiple
                    title={`Recommended shots (${shots.length})`}
                    choices={choices}
                    selected={selected}
                    onChange={setSelected}
                  />
                  <Button variant="primary" disabled={selected.length === 0} onClick={handleAddToTodo}>
                    {selected.length > 0 ? `Add ${selected.length} to to-do` : 'Add to to-do'}
                  </Button>
                  <Divider />
                  <Text as="p" tone="subdued" variant="bodySm">
                    Then open the mood board to generate or upload each shot.
                  </Text>
                </BlockStack>
              </Card>
            </BlockStack>
          </div>

          {/* Footer */}
          <div className="shrink-0" style={{ padding: 16, borderTop: `1px solid ${T.border}` }}>
            <Button variant="primary" size="large" fullWidth onClick={onOpenBoard}>
              Open mood board
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

const sidebarStyles = `
.apc-sidebar {
  animation: apc-sidebar-in 240ms cubic-bezier(0.25, 0.1, 0.25, 1);
}
@keyframes apc-sidebar-in {
  from { transform: translateX(16px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}

.apc-ring {
  position: relative;
  flex: 0 0 auto;
  width: 60px; height: 60px;
  border-radius: 50%;
  background: conic-gradient(var(--c) calc(var(--p) * 1%), #E3E3E3 0);
  display: grid; place-items: center;
}
.apc-ring::before {
  content: '';
  position: absolute;
  inset: 5px;
  border-radius: 50%;
  background: #FFFFFF;
}
.apc-ring__num {
  position: relative;
  font-size: 17px; font-weight: 700; line-height: 1;
}

.apc-callout {
  display: flex; gap: 10px;
  padding: 12px 14px;
  background: #FFF8DB;
  border: 1px solid #FFE8A3;
  border-radius: 12px;
}

@media (prefers-reduced-motion: reduce) {
  .apc-sidebar { animation: none; }
}
`;

export default AnalysisSidebar;
