import { useState } from 'react';
import { Mic, X } from 'lucide-react';
import { Badge, BlockStack, Button, Card, Divider, InlineStack, Text, Thumbnail } from '@shopify/polaris';
import { LazyOrb } from './orb/LazyOrb';
import { primeAudio } from '@/lib/sound';
import { productCoverImage, type FlaggedProduct } from '@/store/store';

const T = {
  surfaceHover: '#F7F7F7',
  text: '#303030',
  textMagic: '#5700D1',
  magic: '#8051FF',
  icon: '#4A4A4A',
};

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

const reasonTone = (reason: string): 'critical' | 'warning' | 'attention' =>
  reason === 'Low conversion' ? 'critical' : reason === 'Weak photos' ? 'warning' : 'attention';

/**
 * Coach Home — the panel the orb expands into. Lists the products the coach has
 * proactively flagged as losing sales to weak photos, ranked by opportunity.
 * "Analyze my product" runs the top pick; each row analyzes that product. Voice
 * is shown as an aspirational affordance (the mic), not yet functional.
 */
export const CoachPanel = ({
  flagged,
  healthyCount,
  onClose,
  onAnalyze,
  onTakeover,
}: {
  flagged: FlaggedProduct[];
  healthyCount: number;
  onClose: () => void;
  onAnalyze: (product: { id: string; name: string }) => void;
  onTakeover: () => void;
}) => {
  const [listening, setListening] = useState(false);
  const hasInsights = flagged.length > 0;
  const topPick = flagged[0]?.product;

  // Aspirational voice affordance: show a short "listening" flourish, then
  // fall back to the reliable click path (analyze the top pick).
  const handleMic = () => {
    setListening(true);
    window.setTimeout(() => {
      setListening(false);
      if (topPick) onAnalyze({ id: topPick.id, name: topPick.name });
    }, 1600);
  };

  return (
    <div className="coach-panel" role="dialog" aria-label="AI Product Advisor">
      <style>{panelStyles}</style>
      <Card padding="0">
        <div className="coach-panel__inner">
          {/* Header */}
          <div className="coach-panel__header">
            <InlineStack align="space-between" blockAlign="center">
              <InlineStack gap="150" blockAlign="center">
                <LazyOrb size={30} state="idle" />
                <Text as="span" variant="headingSm" tone="magic">
                  AI Product Advisor
                </Text>
              </InlineStack>
              <button className="coach-panel__icon" onClick={onClose} aria-label="Close advisor">
                <X size={18} color={T.icon} />
              </button>
            </InlineStack>
          </div>

          {/* Greeting + voice */}
          <div className="coach-panel__greeting">
            <BlockStack gap="300">
              <div className="coach-panel__bubble">
                <Text as="p" variant="bodyMd">
                  {hasInsights
                    ? `${flagged.length} product${flagged.length === 1 ? ' is' : 's are'} losing sales to weak photos. Want me to fix the biggest one first?`
                    : 'Your product photos are looking healthy — nothing losing sales right now.'}
                </Text>
              </div>
              {hasInsights ? (
                <Button
                  variant="primary"
                  tone="success"
                  fullWidth
                  onClick={() => {
                    primeAudio();
                    onTakeover();
                  }}
                >
                  {`✨ Let the advisor fix all ${flagged.length}`}
                </Button>
              ) : null}
              <InlineStack gap="200" blockAlign="center" wrap={false}>
                <div className="coach-panel__cta">
                  <Button
                    fullWidth
                    disabled={!hasInsights}
                    onClick={() => topPick && onAnalyze({ id: topPick.id, name: topPick.name })}
                  >
                    Analyze just one
                  </Button>
                </div>
                <button
                  className={`coach-panel__mic${listening ? ' is-listening' : ''}`}
                  onClick={handleMic}
                  disabled={!hasInsights}
                  aria-label="Talk to the advisor (beta)"
                  title="Voice — coming soon"
                >
                  {listening ? (
                    <span className="coach-panel__wave" aria-hidden="true">
                      <i /><i /><i /><i />
                    </span>
                  ) : (
                    <Mic size={18} color={T.magic} />
                  )}
                </button>
              </InlineStack>
            </BlockStack>
          </div>

          {hasInsights ? (
            <>
              <Divider />
              <div className="coach-panel__section">
                <Text as="h3" variant="headingXs" tone="subdued">
                  LOSING SALES TO WEAK PHOTOS · {flagged.length}
                </Text>
              </div>
              <div className="coach-panel__list">
                {flagged.map(({ product, insight }) => {
                  const cover = product.gallery[0] ?? productCoverImage(product.id);
                  return (
                    <div key={product.id} className="coach-panel__row">
                      <Thumbnail source={cover} alt={product.name} size="small" />
                      <div className="coach-panel__rowbody">
                        <Text as="p" variant="bodyMd" fontWeight="semibold" truncate>
                          {product.name}
                        </Text>
                        <InlineStack gap="150" blockAlign="center">
                          {insight.reasons.map((r) => (
                            <Badge key={r} tone={reasonTone(r)} size="small">
                              {r}
                            </Badge>
                          ))}
                        </InlineStack>
                        <Text as="span" variant="bodySm" tone="subdued">
                          ~{money(insight.lostSalesEstimate)}/mo at risk · {(insight.conversionRate * 100).toFixed(1)}% conv.
                        </Text>
                      </div>
                      <Button onClick={() => onAnalyze({ id: product.id, name: product.name })}>
                        Analyze
                      </Button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}

          {healthyCount > 0 ? (
            <div className="coach-panel__footer">
              <Text as="span" variant="bodySm" tone="subdued">
                {healthyCount} product{healthyCount === 1 ? '' : 's'} looking good ✓
              </Text>
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
};

const panelStyles = `
.coach-panel {
  position: fixed;
  right: 24px;
  bottom: 100px;
  z-index: 69;
  width: 400px;
  max-width: calc(100vw - 32px);
  animation: coach-in 220ms cubic-bezier(0.25, 0.1, 0.25, 1);
}
.coach-panel__inner { display: flex; flex-direction: column; max-height: 72vh; }
.coach-panel__header { padding: 14px 16px; border-bottom: 1px solid #E3E3E3; }
.coach-panel__icon {
  display: inline-flex; padding: 4px; border: none; background: transparent;
  border-radius: 8px; cursor: pointer;
}
.coach-panel__icon:hover { background: ${T.surfaceHover}; }

.coach-panel__greeting { padding: 16px; }
.coach-panel__bubble {
  padding: 12px 14px; border-radius: 4px 14px 14px 14px;
  background: linear-gradient(135deg, #F4EEFF 0%, #EAF0FF 100%);
  border: 1px solid #E4DEFF;
}
.coach-panel__cta { flex: 1; min-width: 0; }

.coach-panel__mic {
  flex: 0 0 auto;
  width: 40px; height: 40px; border-radius: 10px;
  border: 1px solid #E4DEFF; background: #F8F7FF;
  display: inline-flex; align-items: center; justify-content: center;
  cursor: pointer; transition: background 140ms ease;
}
.coach-panel__mic:hover:not(:disabled) { background: #ECE2FF; }
.coach-panel__mic:disabled { opacity: 0.5; cursor: default; }
.coach-panel__mic.is-listening { background: #ECE2FF; border-color: ${T.magic}; }
.coach-panel__wave { display: inline-flex; align-items: center; gap: 2px; height: 18px; }
.coach-panel__wave i {
  width: 3px; height: 6px; border-radius: 2px; background: ${T.magic};
  animation: coach-wave 0.7s ease-in-out infinite;
}
.coach-panel__wave i:nth-child(2) { animation-delay: 0.12s; }
.coach-panel__wave i:nth-child(3) { animation-delay: 0.24s; }
.coach-panel__wave i:nth-child(4) { animation-delay: 0.36s; }

.coach-panel__section { padding: 12px 16px 4px; }
.coach-panel__list { overflow-y: auto; padding: 4px 8px 8px; }
.coach-panel__row {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 8px; border-radius: 10px;
}
.coach-panel__row:hover { background: ${T.surfaceHover}; }
.coach-panel__rowbody { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.coach-panel__footer { padding: 12px 16px; border-top: 1px solid #E3E3E3; text-align: center; }

@keyframes coach-in { from { transform: translateY(12px) scale(0.98); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes coach-wave { 0%, 100% { height: 6px; } 50% { height: 16px; } }
@media (prefers-reduced-motion: reduce) {
  .coach-panel { animation: none; }
  .coach-panel__wave i { animation: none; }
}
`;

export default CoachPanel;
