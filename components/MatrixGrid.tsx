import React, { useMemo, useState } from 'react';
import clsx from 'clsx';
import { MatrixData, TransferQuality, StopTransferMetric } from '../types';

interface Props {
  matrix: MatrixData;
  onCellClick: (metric: StopTransferMetric) => void;
  selectedMetric: StopTransferMetric | null;
}

const QualityColor = {
  [TransferQuality.PERFECT]: 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border-emerald-500/30',
  [TransferQuality.GOOD]: 'bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 border-blue-500/30',
  [TransferQuality.NORMAL]: 'bg-slate-700/30 text-slate-400 hover:bg-slate-700/50 border-slate-700/30',
  [TransferQuality.BAD]: 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border-rose-500/30',
};

const MatrixGrid: React.FC<Props> = ({ matrix, onCellClick, selectedMetric }) => {
  const [hoverRow, setHoverRow] = useState<string | null>(null);
  const [hoverCol, setHoverCol] = useState<string | null>(null);

  // Flatten logic for rows: One row per Stop + FromRoute combination
  const rows = useMemo(() => {
    const r: { stop: string; fromRoute: string }[] = [];
    matrix.stops.forEach(stop => {
      const fromRoutes = Object.keys(matrix.cells[stop] || {});
      fromRoutes.forEach(from => {
        r.push({ stop, fromRoute: from });
      });
    });
    return r;
  }, [matrix]);

  // If no data
  if (rows.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">
        <p>No connections found for current filters.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto custom-scrollbar relative bg-slate-950">
      <table className="border-collapse w-full min-w-[800px]">
        {/* Header (To Routes) */}
        <thead>
          <tr>
            <th className="sticky top-0 left-0 z-50 bg-slate-950 border-b border-r border-slate-800 p-4 min-w-[260px] text-left shadow-xl align-bottom">
              <div className="text-sm font-bold text-slate-300 uppercase tracking-wider">Stop / Origin</div>
            </th>
            {matrix.routes.map(routeId => (
              <th 
                key={routeId}
                className={clsx(
                  "sticky top-0 z-40 bg-slate-950 border-b border-slate-800 p-2 min-w-[64px] max-w-[80px] text-sm font-medium transition-colors align-bottom h-48",
                  hoverCol === routeId ? "bg-slate-900 text-white shadow-[0_0_15px_rgba(0,0,0,0.5)]" : "text-slate-300"
                )}
              >
                {/* 
                  Vertical Text Fix:
                  [writing-mode:vertical-rl] -> Makes text vertical, reading top-to-bottom.
                  rotate-180 -> Flips it to read bottom-to-top (standard for charts).
                */}
                <div className="flex justify-center items-end h-full pb-2">
                   <div className="[writing-mode:vertical-rl] rotate-180 whitespace-nowrap tracking-wider">{routeId}</div>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        
        <tbody>
          {rows.map((row, idx) => {
             // Check if stop header should be rendered (if it's the first time seeing this stop)
             const isNewStop = idx === 0 || rows[idx - 1].stop !== row.stop;
             const rowKey = `${row.stop}-${row.fromRoute}`;

             return (
               <React.Fragment key={rowKey}>
                  <tr 
                    className={clsx("group transition-colors", hoverRow === rowKey ? "bg-slate-900/60" : "hover:bg-slate-900/20")}
                    onMouseEnter={() => setHoverRow(rowKey)}
                    onMouseLeave={() => setHoverRow(null)}
                  >
                    {/* Sticky Left Column (Y-Axis) */}
                    <td className="sticky left-0 z-30 bg-slate-950 border-r border-slate-800 p-0 shadow-lg">
                      <div className="flex items-stretch min-h-[56px]">
                         {/* Stop Name Grouping Indicator */}
                         <div className={clsx("w-1.5 flex-shrink-0 transition-colors", isNewStop ? "bg-indigo-500" : "bg-slate-900/30")}></div>
                         
                         <div className="flex-1 p-3 flex flex-col justify-center min-w-[250px]">
                            {isNewStop && (
                              <div className="text-sm font-bold text-slate-100 mb-1 truncate max-w-[240px] leading-tight" title={row.stop}>
                                {row.stop}
                              </div>
                            )}
                            <div className="flex items-center gap-2 pl-1">
                                <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">From</div>
                                <div className="bg-slate-900 border border-slate-700/50 text-indigo-200 px-2 py-0.5 rounded text-xs font-mono shadow-sm">
                                  {row.fromRoute}
                                </div>
                            </div>
                         </div>
                      </div>
                    </td>

                    {/* Matrix Cells */}
                    {matrix.routes.map(toRouteId => {
                      const metric = matrix.cells[row.stop]?.[row.fromRoute]?.[toRouteId];
                      const isSelf = row.fromRoute === toRouteId;
                      const isHovered = hoverCol === toRouteId;
                      const isSelected = selectedMetric && selectedMetric.stopName === row.stop && selectedMetric.fromRouteId === row.fromRoute && selectedMetric.toRouteId === toRouteId;

                      return (
                        <td 
                          key={toRouteId}
                          className={clsx(
                            "border border-slate-800/50 p-1 relative transition-colors",
                            isHovered ? "bg-slate-900/40" : "",
                            isSelf ? "bg-slate-950/80 pattern-diagonal-lines" : ""
                          )}
                          onMouseEnter={() => setHoverCol(toRouteId)}
                          onMouseLeave={() => setHoverCol(null)}
                        >
                          {metric ? (
                            <button
                              onClick={() => onCellClick(metric)}
                              className={clsx(
                                "w-full h-12 rounded flex flex-col items-center justify-center border transition-all duration-200",
                                QualityColor[metric.quality],
                                isSelected ? "ring-2 ring-indigo-500 z-10 scale-105 shadow-lg" : "hover:scale-105"
                              )}
                              title={`${metric.avgWaitTime}m wait (${metric.connectionCount} connections)`}
                            >
                              <span className="text-base font-bold leading-none">{metric.avgWaitTime}<span className="text-[10px] font-normal opacity-70 ml-0.5">m</span></span>
                            </button>
                          ) : (
                            !isSelf && <div className="w-full h-12 flex items-center justify-center opacity-20">
                                <div className="w-1 h-1 bg-slate-700 rounded-full"></div>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
               </React.Fragment>
             );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default MatrixGrid;