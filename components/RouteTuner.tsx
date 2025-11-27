import React from 'react';
import { Settings2, RotateCcw } from 'lucide-react';
import clsx from 'clsx';

interface Props {
  routes: string[];
  offsets: Record<string, number>;
  onOffsetChange: (routeId: string, offset: number) => void;
  onReset: () => void;
}

const RouteTuner: React.FC<Props> = ({ routes, offsets, onOffsetChange, onReset }) => {
  return (
    <div className="bg-slate-900 p-4 rounded-lg border border-slate-800 shadow-sm space-y-4">
      <div className="flex items-center justify-between text-slate-400">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider">
          <Settings2 className="w-4 h-4" />
          Schedule Tuner
        </div>
        <button 
          onClick={onReset}
          className="text-xs flex items-center gap-1 hover:text-white transition-colors"
          title="Reset all offsets"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>
      
      <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
        {routes.map(routeId => {
          const val = offsets[routeId] || 0;
          return (
            <div key={routeId} className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono text-slate-300 truncate max-w-[120px]" title={routeId}>{routeId}</span>
                <span className={clsx(
                  "font-bold",
                  val > 0 ? "text-emerald-400" : val < 0 ? "text-rose-400" : "text-slate-500"
                )}>
                  {val > 0 ? '+' : ''}{val}m
                </span>
              </div>
              <input
                type="range"
                min="-30"
                max="30"
                step="1"
                value={val}
                onChange={(e) => onOffsetChange(routeId, parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <div className="flex justify-between text-[10px] text-slate-600 font-mono">
                <span>-30m</span>
                <span>0</span>
                <span>+30m</span>
              </div>
            </div>
          );
        })}
        {routes.length === 0 && (
          <div className="text-xs text-slate-600 italic text-center py-4">
            No active routes to tune.
          </div>
        )}
      </div>
    </div>
  );
};

export default RouteTuner;