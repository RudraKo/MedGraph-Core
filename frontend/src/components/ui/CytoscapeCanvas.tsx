import React, { useEffect, useRef } from 'react';
import cytoscape from 'cytoscape';

interface CytoscapeCanvasProps {
  elements: {
    nodes: Array<{ data: { id: string; label: string } }>;
    edges: Array<{ data: { id: string; source: string; target: string; severity: string; color: string; explanation: string } }>;
  };
  onEdgeClick?: (explanation: string, severity: string, pair: string) => void;
}

export const CytoscapeCanvas: React.FC<CytoscapeCanvasProps> = ({ elements, onEdgeClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Build flat elements list for cytoscape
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

    // Initialize cytoscape instance
    const cy = cytoscape({
      container: containerRef.current,
      elements: cyElements,
      style: [
        {
          selector: 'node',
          style: {
            'label': 'data(label)',
            'background-color': '#0ea5e9', // Sky-500
            'color': '#f8fafc', // Slate-50
            'font-size': '12px',
            'font-weight': 'bold',
            'text-valign': 'center',
            'text-halign': 'center',
            'width': '65px',
            'height': '65px',
            'border-width': '2px',
            'border-color': '#0284c7', // Sky-600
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
            'color': '#cbd5e1', // Slate-300
            'text-background-color': '#0f172a', // Slate-900
            'text-background-opacity': 0.8,
            'text-background-padding': '2px',
            'text-background-shape': 'roundrectangle'
          }
        },
        {
          selector: 'node:selected',
          style: {
            'border-color': '#38bdf8', // Sky-400
            'border-width': '4px'
          }
        },
        {
          selector: 'edge:selected',
          style: {
            'width': 6,
            'line-color': '#f43f5e' // Rose-500 highlight on select
          }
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

    // Register edge click listener
    if (onEdgeClick) {
      cy.on('tap', 'edge', (evt) => {
        const edge = evt.target;
        const explanation = edge.data('explanation') || 'No explanation provided.';
        const severity = edge.data('severity') || 'unknown';
        const pair = `${edge.data('source')} ↔ ${edge.data('target')}`;
        onEdgeClick(explanation, severity, pair);
      });
    }

    // Resize handler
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

  return (
    <div className="relative w-full h-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-inner">
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />
      {elements.edges.length === 0 && elements.nodes.length > 0 && (
        <div className="absolute bottom-4 left-4 bg-slate-950/80 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-xs text-slate-400">
          No drug interactions detected.
        </div>
      )}
    </div>
  );
};
