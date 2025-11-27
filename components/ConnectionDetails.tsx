import React, { useState } from 'react';
import { X, Clock, ArrowRight, BrainCircuit, Loader2 } from 'lucide-react';
import { StopTransferMetric, TransferQuality } from '../types';
import { analyzeSpecificConnection } from '../services/geminiService';
import clsx from 'clsx';
import ReactMarkdown from 'react-markdown';

interface Props {
  metric: StopTransferMetric | null;
  onClose: () => void;
}

const ConnectionDetails: React.FC<Props> = ({ metric, onClose }) => {
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  // Reset AI when metric changes
  React.useEffect(() => {
    setAiResponse(null);
  }, [metric]);

  if (!metric) return null;

  const handleAiAsk = async () => {
    setLoadingAi(true);
    const res = await analyzeSpecificConnection(metric.stopName, metric.fromRouteId, metric.toRouteId, metric.connections);
    setAiResponse(res);
    setLoadingAi(false);
  };

  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed right-0 top-16 bottom-0 w-96 bg-slate-900 border-l border-slate-800 shadow-2xl z-50 overflow-y-auto custom-scrollbar p-6 transform transition-transform duration-300">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">{metric.stopName}</h2>
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span className="font-mono bg-slate-800 px-2 py-0.5 rounded">{metric.fromRouteId}</span>
            <ArrowRight className="w-3 h-3" />
            <span className="font-mono bg-slate-800 px-2 py-0.5 rounded">{metric.toRouteId}</span>
          </div>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* AI Section */}
      <div className="mb-8 p-4 bg-gradient-to-br from-indigo-900/30 to-purple-900/30 border border-indigo-500/20 rounded-xl">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-indigo-300 flex items-center gap-2">
            <BrainCircuit className="w-4 h-4" /> Optimization
          </h3>
          <button 
            onClick={handleAiAsk} 
            disabled={loadingAi}
            className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded shadow-lg transition-all"
          >
            {loadingAi ? <Loader2 className="w-3 h-3 animate-spin"/> : "Analyze"}
          </button>
        </div>
        {aiResponse && (
           <div className="text-sm text-slate-300 prose prose-invert prose-p:leading-relaxed">
             <ReactMarkdown>{aiResponse}</ReactMarkdown>
           </div>
        )}
      </div>

      {/* Connections List */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Scheduled Transfers</h3>
        {metric.connections.map((conn, i) => (
          <div key={i} className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
            <div className="flex justify-between items-center text-xs mb-2">
              <span className="text-slate-500">Trip {conn.fromTripId}</span>
              <span className="text-slate-500">Trip {conn.toTripId}</span>
            </div>
            
            <div className="flex items-center justify-between gap-2">
              <div className="bg-slate-900 px-2 py-1 rounded text-sm font-mono text-slate-300">
                {formatTime(conn.arrivalTime)}
              </div>
              
              <div className="flex-1 flex flex-col items-center">
                <div className={clsx("h-1.5 w-full rounded-full mb-1", {
                  'bg-emerald-500': conn.quality === TransferQuality.PERFECT,
                  'bg-blue-500': conn.quality === TransferQuality.GOOD,
                  'bg-slate-600': conn.quality === TransferQuality.NORMAL,
                  'bg-rose-500': conn.quality === TransferQuality.BAD,
                })} />
                <span className={clsx("text-xs font-bold", {
                  'text-emerald-400': conn.quality === TransferQuality.PERFECT,
                  'text-blue-400': conn.quality === TransferQuality.GOOD,
                  'text-slate-400': conn.quality === TransferQuality.NORMAL,
                  'text-rose-400': conn.quality === TransferQuality.BAD,
                })}>{conn.waitTime} min wait</span>
              </div>

              <div className="bg-slate-900 px-2 py-1 rounded text-sm font-mono text-slate-300">
                {formatTime(conn.departureTime)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ConnectionDetails;