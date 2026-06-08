import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import cytoscape from 'cytoscape';

export interface CytoscapeCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
}

interface CytoscapeCanvasProps {
  elements: {
    nodes: Array<{ data: { id: string; label: string } }>;
    edges: Array<{ data: { id: string; source: string; target: string; severity: string; color: string; explanation: string } }>;
  };
  searchTerm?: string;
  hiddenSeverities?: string[];
  onEdgeClick?: (explanation: string, severity: string, pair: string) => void;
}

export const CytoscapeCanvas = forwardRef<CytoscapeCanvasHandle, CytoscapeCanvasProps>(
  ({ elements, searchTerm = '', hiddenSeverities = [], onEdgeClick }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const cyRef = useRef<cytoscape.Core | null>(null);
    const [hoverData, setHoverData] = useState<{ x: number; y: number; text: string; type: 'node' | 'edge' } | null>(null);

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        if (cyRef.current) {
          cyRef.current.zoom(cyRef.current.zoom() * 1.2);
        }
      },
      zoomOut: () => {
        if (cyRef.current) {
          cyRef.current.zoom(cyRef.current.zoom() * 0.8);
        }
      },
      fitView: () => {
        if (cyRef.current) {
          cyRef.current.fit(undefined, 40);
        }
      }
    }));

    useEffect(() => {
      if (!containerRef.current) return;

      const cyElements: cytoscape.ElementDefinition[] = [
        ...elements.nodes.map(n => ({
          group: 'nodes' as const,
          data: { id: n.data.id, label: n.data.label }
        })),
        ...elements.edges.map(e => ({
          group: 'edges' as const,
          data: {
            id: e.data.id,
            source: e.data.source,
            target: e.data.target,
            severity: e.data.severity,
            color: e.data.color,
            explanation: e.data.explanation
          }
        }))
      ];

      const cy = cytoscape({
        container: containerRef.current,
        elements: cyElements,
        style: [
          {
            selector: 'node',
            style: {
              'label': 'data(label)',
              'background-color': '#0ea5e9',
              'color': '#f8fafc',
              'font-size': '12px',
              'font-weight': 'bold',
              'text-valign': 'center',
              'text-halign': 'center',
              'width': '65px',
              'height': '65px',
              'border-width': '2px',
              'border-color': '#0284c7',
              'text-outline-color': '#0ea5e9',
              'text-outline-width': '1px',
              'overlay-padding': '4px',
              'z-index': 10
            }
          },
          {
            selector: 'edge',
            style: {
              'width': 4,
              'line-color': 'data(color)',
              'target-arrow-color': 'data(color)',
              'target-arrow-shape': 'triangle',
              'curve-style': 'bezier',
              'overlay-padding': '3px',
              'label': 'data(severity)',
              'font-size': '9px',
              'color': '#cbd5e1',
              'text-background-color': '#0f172a',
              'text-background-opacity': 0.8,
              'text-background-padding': '2px',
              'text-background-shape': 'roundrectangle'
            }
          },
          {
            selector: 'node:selected',
            style: {
              'border-color': '#38bdf8',
              'border-width': '4px'
            }
          },
          {
            selector: 'edge:selected',
            style: {
              'width': 6,
              'line-color': '#f43f5e'
            }
          },
          {
            selector: '.dimmed',
            style: {
              'opacity': 0.15
            } as any
          },
          {
            selector: '.hidden',
            style: {
              'display': 'none'
            } as any
          }
        ],
        layout: {
          name: 'cose',
          animate: true,
          animationDuration: 500,
          fit: true,
          padding: 40,
          nodeOverlap: 20,
          componentSpacing: 40,
          refresh: 20
        } as any
      });

      cyRef.current = cy;

      if (onEdgeClick) {
        cy.on('tap', 'edge', (evt) => {
          const edge = evt.target;
          const explanation = edge.data('explanation') || 'No explanation provided.';
          const severity = edge.data('severity') || 'unknown';
          const pair = `${edge.data('source')} ↔ ${edge.data('target')}`;
          onEdgeClick(explanation, severity, pair);
        });
      }

      cy.on('mouseover', 'node', (evt) => {
        const node = evt.target;
        const pos = evt.renderedPosition;
        setHoverData({ x: pos.x, y: pos.y, text: node.data('label'), type: 'node' });
      });

      cy.on('mouseout', 'node', () => {
        setHoverData(null);
      });

      cy.on('mouseover', 'edge', (evt) => {
        const edge = evt.target;
        const pos = evt.renderedPosition;
        const text = `${edge.data('severity').toUpperCase()}: ${edge.data('explanation')}`;
        setHoverData({ x: pos.x, y: pos.y, text, type: 'edge' });
      });

      cy.on('mouseout', 'edge', () => {
        setHoverData(null);
      });

      const handleResize = () => {
        if (cyRef.current) {
          cyRef.current.resize();
          cyRef.current.fit();
        }
      };
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        if (cyRef.current) {
          cyRef.current.destroy();
        }
      };
    }, [elements, onEdgeClick]);

    useEffect(() => {
      if (!cyRef.current) return;
      const cy = cyRef.current;

      cy.elements().removeClass('dimmed hidden');

      if (hiddenSeverities.length > 0) {
        cy.edges().forEach(edge => {
          if (hiddenSeverities.includes(edge.data('severity').toLowerCase())) {
            edge.addClass('hidden');
          }
        });
      }

      if (searchTerm) {
        const lowerTerm = searchTerm.toLowerCase();
        cy.nodes().forEach(node => {
          if (!node.data('label').toLowerCase().includes(lowerTerm)) {
            node.addClass('dimmed');
            node.connectedEdges().addClass('dimmed');
          }
        });
      }
    }, [searchTerm, hiddenSeverities]);

    return (
      <div className="relative w-full h-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-inner">
        <div ref={containerRef} className="absolute inset-0 w-full h-full" />
        
        {elements.edges.length === 0 && elements.nodes.length > 0 && (
          <div className="absolute bottom-4 left-4 bg-slate-950/80 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-xs text-slate-400">
            No drug interactions detected.
          </div>
        )}

        {hoverData && (
          <div 
            className="absolute z-50 pointer-events-none bg-slate-950/90 backdrop-blur text-slate-200 border border-slate-700 p-2 rounded-lg text-xs font-medium max-w-xs shadow-xl"
            style={{ 
              left: hoverData.x + 15, 
              top: hoverData.y + 15,
              transform: 'translate(0, 0)'
            }}
          >
            {hoverData.text}
          </div>
        )}
      </div>
    );
  }
);

CytoscapeCanvas.displayName = 'CytoscapeCanvas';
