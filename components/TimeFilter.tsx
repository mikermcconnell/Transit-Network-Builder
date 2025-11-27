import React from 'react';
import { TimeRange } from '../types';
import { Sun, Moon, Sunrise, Sunset, Clock } from 'lucide-react';

interface Props {
  range: TimeRange;
  onChange: (range: TimeRange) => void;
}

const formatHour = (h: number) => {
  const normalized = h % 24;
  return `${normalized.toString().padStart(2, '0')}:00`;
};

const PRESETS = [
  { label: 'Morning', icon: <Sunrise className="w-3 h-3"/>, range: { start: 6, end: 12 } },
  { label: 'Afternoon', icon: <Sun className="w-3 h-3"/>, range: { start: 12, end: 17 } },
  { label: 'Evening', icon: <Sunset className="w-3 h-3"/>, range: { start: 17, end: 21 } },
  { label: 'Night', icon: <Moon className="w-3 h-3"/>, range: { start: 21, end: 28 } },
];

const TimeFilter: React.FC<Props> = ({ range, onChange }) => {
  return (
    <div className="bg-slate-900 p-4 rounded-lg border border-slate-800 shadow-sm space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-400 uppercase tracking-wider">
        <Clock className="w-4 h-4" />
        Analysis Window
      </div>

      {/* Slider */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-xs text-slate-500 font-mono">
           <span>{formatHour(range.start)}</span>
           <span>{formatHour(range.end)}</span>
        </div>
        <div className="relative h-2 bg-slate-800 rounded-full mt-1">
            <input 
              type="range" 
              min={0} 
              max={28} 
              value={range.start} 
              onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (val < range.end) onChange({ ...range, start: val });
              }}
              className="absolute w-full h-full opacity-0 cursor-pointer z-10"
            />
             <input 
              type="range" 
              min={0} 
              max={28} 
              value={range.end} 
              onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (val > range.start) onChange({ ...range, end: val });
              }}
              className="absolute w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div 
              className="absolute h-full bg-indigo-600 rounded-full opacity-70"
              style={{ 
                  left: `${(range.start / 28) * 100}%`, 
                  right: `${100 - (range.end / 28) * 100}%` 
              }}
            />
             <div 
              className="absolute h-3 w-3 bg-white rounded-full shadow top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ left: `${(range.start / 28) * 100}%` }}
            />
             <div 
              className="absolute h-3 w-3 bg-white rounded-full shadow top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ left: `${(range.end / 28) * 100}%` }}
            />
        </div>
      </div>

      {/* Presets Grid */}
      <div className="grid grid-cols-2 gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => onChange(preset.range)}
            className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 hover:text-white text-slate-400 rounded transition-colors border border-slate-700/50"
          >
            {preset.icon}
            {preset.label}
          </button>
        ))}
         <button
            onClick={() => onChange({ start: 0, end: 28 })}
            className="col-span-2 text-xs text-center text-slate-500 hover:text-slate-300 py-1"
          >
            Reset to All Day
          </button>
      </div>
    </div>
  );
};

export default TimeFilter;