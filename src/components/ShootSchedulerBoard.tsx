import * as React from 'react';
import { useState } from 'react';
import { CheckCircle2, ImageIcon } from 'lucide-react';
import { useShots, useProducts, useAppActions, type ShotState, type ShotSource } from '@/store/store';
type ColumnDef = {
  id: ShotState;
  title: string;
};
const COLUMNS: ColumnDef[] = [{
  id: 'To shoot',
  title: 'To Shoot'
}, {
  id: 'Shooting',
  title: 'Shooting'
}, {
  id: 'Done',
  title: 'Done'
}];
type ShootCard = {
  id: string;
  productId: string;
  state: ShotState;
  title: string;
  productName: string;
  image: string | null;
  source: ShotSource | null;
  stat: string;
};
export const ShootSchedulerBoard: React.FC<{
  onOpenBoard?: (product: { id: string; name: string }) => void;
}> = ({ onOpenBoard }) => {
  const shots = useShots();
  const products = useProducts();
  const { setShotState } = useAppActions();
  // Cards are derived live from the store so additions from the analysis
  // sidebar appear here, and column moves persist. Only shots sent to the
  // pipeline (inPipeline) show up.
  const nameOf = (productId: string) => products.find(p => p.id === productId)?.name ?? '';
  const cards: ShootCard[] = shots
    .filter(shot => shot.inPipeline)
    .map(shot => ({
      id: shot.id,
      productId: shot.productId,
      state: shot.state,
      title: shot.title,
      productName: nameOf(shot.productId),
      image: shot.image,
      source: shot.source,
      stat: shot.stat
    }));
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ShotState | null>(null);
  const handleDragStart = (event: React.DragEvent<HTMLDivElement>, cardId: string) => {
    setDraggingId(cardId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', cardId);
  };
  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverColumn(null);
  };
  const handleDragOver = (event: React.DragEvent<HTMLElement>, columnId: ShotState) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };
  const handleDragLeave = (event: React.DragEvent<HTMLElement>, columnId: ShotState) => {
    const related = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(related)) {
      setDragOverColumn(current => current === columnId ? null : current);
    }
  };
  const handleDrop = (event: React.DragEvent<HTMLElement>, columnId: ShotState) => {
    event.preventDefault();
    const cardId = event.dataTransfer.getData('text/plain') || draggingId;
    if (cardId) {
      setShotState(cardId, columnId);
    }
    setDraggingId(null);
    setDragOverColumn(null);
  };
  return <div style={{
    backgroundColor: '#F1F1F1',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
    color: '#303030',
    minHeight: '100%',
    width: '100%',
    boxSizing: 'border-box',
    padding: '24px'
  }}>
      
      <header style={{
      maxWidth: 1040,
      margin: '0 auto 20px'
    }}>
        <h1 style={{
        fontSize: 24,
        lineHeight: '32px',
        fontWeight: 700,
        letterSpacing: '-0.2px',
        margin: 0,
        color: '#303030'
      }}>
          
          Photo Shoot Scheduler
        </h1>
        <p style={{
        fontSize: 13,
        lineHeight: '20px',
        color: '#616161',
        margin: '4px 0 0'
      }}>
          
          Drag shots between columns to move them through your production pipeline.
        </p>
      </header>

      <div style={{
      maxWidth: 1040,
      margin: '0 auto',
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: 16,
      alignItems: 'start'
    }}>
        
        {COLUMNS.map(column => {
        const columnCards = cards.filter(card => card.state === column.id);
        const isOver = dragOverColumn === column.id;
        return <section key={column.id} aria-label={column.title} onDragOver={event => handleDragOver(event, column.id)} onDragLeave={event => handleDragLeave(event, column.id)} onDrop={event => handleDrop(event, column.id)} style={{
          backgroundColor: isOver ? '#EAF4FF' : '#FFFFFF',
          border: `1px solid ${isOver ? '#005BD3' : '#E3E3E3'}`,
          borderRadius: 12,
          padding: 12,
          boxShadow: '0px 1px 0px 0px rgba(26, 26, 26, 0.07)',
          transition: 'background-color 150ms cubic-bezier(0.25,0.1,0.25,1), border-color 150ms cubic-bezier(0.25,0.1,0.25,1)',
          minHeight: 220
        }}>
              
              <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 12
          }}>
                
                <h2 style={{
              fontSize: 14,
              lineHeight: '20px',
              fontWeight: 650,
              margin: 0,
              color: '#303030'
            }}>
                  
                  {column.title}
                </h2>
                <span style={{
              fontSize: 12,
              lineHeight: '16px',
              fontWeight: 550,
              color: '#616161',
              backgroundColor: '#F1F1F1',
              borderRadius: 8,
              padding: '1px 8px'
            }}>
                  
                  {columnCards.length}
                </span>
              </div>

              <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
                {columnCards.length === 0 ? <p style={{
              textAlign: 'center',
              fontSize: 13,
              lineHeight: '20px',
              color: '#616161',
              fontStyle: 'italic',
              margin: 0,
              padding: '24px 0'
            }}>
                  
                    Nothing here yet.
                  </p> : columnCards.map(card => {
              const isDragging = draggingId === card.id;
              return <div key={card.id} draggable onDragStart={event => handleDragStart(event, card.id)} onDragEnd={handleDragEnd} className="shoot-card" style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E3E3E3',
                borderRadius: 12,
                padding: 12,
                boxShadow: '0px 1px 0px 0px rgba(26, 26, 26, 0.07)',
                opacity: isDragging ? 0.5 : 1,
                cursor: 'grab',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                transition: 'background-color 100ms cubic-bezier(0.25,0.1,0.25,1)'
              }}>
                      
                        <div style={{
                  display: 'flex',
                  gap: 12
                }}>
                          <div style={{
                    position: 'relative',
                    width: 48,
                    height: 48,
                    flexShrink: 0
                  }}>
                          
                            {card.image ? <img src={card.image} alt={`${card.productName} reference`} style={{
                      width: 48,
                      height: 48,
                      borderRadius: 8,
                      objectFit: 'cover',
                      display: 'block'
                    }} /> : <div aria-hidden="true" style={{
                      width: 48,
                      height: 48,
                      borderRadius: 8,
                      backgroundColor: '#F1F1F1',
                      border: '1px solid #E3E3E3'
                    }} />}
                          
                            {card.state === 'Done' && <span aria-label="Shot complete" style={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      backgroundColor: '#047B5D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1.5px solid #FFFFFF',
                      boxSizing: 'border-box'
                    }}>
                            
                                <CheckCircle2 size={10} color="#FFFFFF" strokeWidth={3} aria-hidden="true" />
                            
                              </span>}
                          </div>

                          <div style={{
                    minWidth: 0,
                    flex: 1
                  }}>
                            <p style={{
                      fontSize: 13,
                      lineHeight: '20px',
                      fontWeight: 650,
                      color: '#303030',
                      margin: 0
                    }}>
                            
                              {card.title} — {card.productName}
                            </p>
                            <p style={{
                      fontSize: 12,
                      lineHeight: '16px',
                      color: '#616161',
                      margin: '2px 0 0'
                    }}>
                            
                              {card.productName}
                            </p>
                          </div>
                        </div>

                        <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flexWrap: 'wrap'
                }}>
                        
                          {card.source === 'ai' && <span style={{
                    fontSize: 10,
                    lineHeight: 1,
                    fontWeight: 700,
                    letterSpacing: '0.3px',
                    color: '#5700D1',
                    backgroundColor: '#E9E5FF',
                    borderRadius: 4,
                    padding: '3px 6px'
                  }}>
                          
                              AI
                            </span>}
                          <span style={{
                    fontSize: 10,
                    lineHeight: 1,
                    fontWeight: 550,
                    color: '#616161',
                    backgroundColor: '#F1F1F1',
                    borderRadius: 4,
                    padding: '3px 6px'
                  }}>
                          
                            {card.stat}
                          </span>
                        </div>

                        {onOpenBoard && <button type="button" onMouseDown={event => event.stopPropagation()} onClick={() => onOpenBoard({
                  id: card.productId,
                  name: card.productName
                })} className="shoot-card__board" style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  height: 30,
                  borderRadius: 8,
                  border: '1px solid #D8C9FF',
                  backgroundColor: '#F4EEFF',
                  color: '#5700D1',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}>
                            <ImageIcon size={14} />
                            {card.state === 'Done' ? 'View in mood board' : 'Make this shot'}
                          </button>}
                      </div>;
            })}
              </div>
            </section>;
      })}
      </div>

      <style>{`
        .shoot-card:hover {
          background-color: #F7F7F7 !important;
        }
        .shoot-card:active {
          cursor: grabbing;
        }
        .shoot-card__board:hover {
          background-color: #ECE2FF !important;
        }
      `}</style>
    </div>;
};
export default ShootSchedulerBoard;