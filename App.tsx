import React, { useState, useEffect, useMemo } from 'react';
import { BusRoute, MatrixData, StopTransferMetric, TimeRange } from './types';
import { generateSampleData } from './utils/sampleData';
import { calculateMatrix } from './utils/scheduleHelpers';
import MatrixGrid from './components/MatrixGrid';
import ConnectionDetails from './components/ConnectionDetails';
import RouteTuner from './components/RouteTuner';
import UploadSection from './components/UploadSection';
import NetworkAnalysis from './components/NetworkAnalysis';
import TimeFilter from './components/TimeFilter';
import { Layers, Trash2 } from 'lucide-react';

const App: React.FC = () => {
  // State
  const [routes, setRoutes] = useState<BusRoute[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>('Weekday');
  const [timeRange, setTimeRange] = useState<TimeRange>({ start: 0, end: 28 });
  const [selectedCell, setSelectedCell] = useState<StopTransferMetric | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [useSample, setUseSample] = useState(false);
  
  // Schedule Offset State
  const [routeOffsets, setRouteOffsets] = useState<Record<string, number>>({});

  // Initialize with Sample Data or empty
  useEffect(() => {
    if (useSample) {
        setRoutes(generateSampleData());
    } else {
        setRoutes([]);
    }
  }, [useSample]);

  // Derived Matrix State (Memoized for performance)
  const matrix: MatrixData = useMemo(() => {
    if (routes.length === 0) return { stops: [], routes: [], cells: {} };
    // Pass timeRange and routeOffsets for calculation
    return calculateMatrix(routes, timeRange, selectedDay, routeOffsets);
  }, [routes, selectedDay, routeOffsets, timeRange]);

  const handleDataLoaded = (newRoutes: BusRoute[]) => {
    setRoutes(prev => [...prev, ...newRoutes]);
  };

  const clearData = () => {
    setRoutes([]);
    setUseSample(false);
    setSelectedCell(null);
    setRouteOffsets({});
    setTimeRange({ start: 0, end: 28 });
  };

  const handleOffsetChange = (routeId: string, offset: number) => {
    setRouteOffsets(prev => ({
      ...prev,
      [routeId]: offset
    }));
  };

  const resetOffsets = () => {
    setRouteOffsets({});
  };

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-200">
      {/* HEADER */}
      <header className="h-16 border-b border-slate-800 bg-slate-950 flex items-center justify-between px-6 shrink-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center">
            <Layers className="text-white w-5 h-5" />
          </div>
          <h1 className="font-bold text-lg tracking-tight">Transit Network Builder</h1>
          <span className="text-xs bg-slate-800 px-2 py-0.5 rounded text-slate-400">v1.2</span>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center bg-slate-900 rounded-lg p-1 border border-slate-800">
             {['Weekday', 'Saturday', 'Sunday'].map(d => (
                 <button
                    key={d}
                    onClick={() => setSelectedDay(d)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${selectedDay === d ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                 >
                    {d}
                 </button>
             ))}
          </div>
          
          <div className="h-8 w-px bg-slate-800"></div>

          <UploadSection 
            onDataLoaded={handleDataLoaded} 
            isProcessing={isProcessing}
            setIsProcessing={setIsProcessing}
          />
          
          {routes.length > 0 && (
             <button onClick={clearData} className="text-slate-500 hover:text-rose-500 transition-colors" title="Clear All">
                <Trash2 className="w-5 h-5" />
             </button>
          )}
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT PANEL: Filters & Stats */}
        <aside className="w-80 border-r border-slate-800 bg-slate-950/50 flex flex-col p-4 gap-6 overflow-y-auto custom-scrollbar">
            
            {/* Intro / Empty State */}
            {routes.length === 0 && (
                <div className="text-center p-6 border-2 border-dashed border-slate-800 rounded-xl bg-slate-900/20">
                    <p className="text-slate-400 text-sm mb-4">No schedules loaded.</p>
                    <button 
                        onClick={() => setUseSample(true)}
                        className="text-xs text-indigo-400 underline hover:text-indigo-300"
                    >
                        Load Sample Data
                    </button>
                </div>
            )}

            {/* Controls */}
            <div className="space-y-4">
                {routes.length > 0 && (
                  <>
                    <TimeFilter range={timeRange} onChange={setTimeRange} />
                    
                    <RouteTuner 
                      routes={matrix.routes}
                      offsets={routeOffsets}
                      onOffsetChange={handleOffsetChange}
                      onReset={resetOffsets}
                    />
                    
                    <NetworkAnalysis matrix={matrix} />
                  </>
                )}
            </div>

            {/* Stats */}
            {routes.length > 0 && (
                <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="bg-slate-900 p-3 rounded border border-slate-800">
                        <div className="text-2xl font-bold text-white">{matrix.stops.length}</div>
                        <div className="text-[10px] uppercase text-slate-500 tracking-wider">Active Stops</div>
                    </div>
                    <div className="bg-slate-900 p-3 rounded border border-slate-800">
                        <div className="text-2xl font-bold text-white">{matrix.routes.length}</div>
                        <div className="text-[10px] uppercase text-slate-500 tracking-wider">Routes</div>
                    </div>
                </div>
            )}
            
            <div className="mt-auto text-[10px] text-slate-600">
                <p>Transfer Tolerance:</p>
                <ul className="list-disc pl-4 mt-1 space-y-1">
                    <li>Bus: 3-8m ideal</li>
                    <li>Train: 8-15m ideal</li>
                    <li>Max Wait: 60m</li>
                </ul>
            </div>
        </aside>

        {/* CENTER: Matrix */}
        <main className="flex-1 flex flex-col min-w-0 bg-slate-950 relative">
            <MatrixGrid 
                matrix={matrix} 
                onCellClick={setSelectedCell}
                selectedMetric={selectedCell}
            />
        </main>

        {/* RIGHT: Slide-over Details */}
        {selectedCell && (
            <ConnectionDetails 
                metric={selectedCell} 
                onClose={() => setSelectedCell(null)} 
            />
        )}
      </div>
    </div>
  );
};

export default App;