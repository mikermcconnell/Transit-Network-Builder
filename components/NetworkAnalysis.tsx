import React, { useState } from 'react';
import { Sparkles, Loader2, AlertTriangle, CheckCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { MatrixData, TransferQuality } from '../types';
import { analyzeNetwork } from '../services/geminiService';

interface Props {
  matrix: MatrixData;
}

const NetworkAnalysis: React.FC<Props> = ({ matrix }) => {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performAudit = async () => {
    setLoading(true);
    
    let badCount = 0;
    let perfectCount = 0;
    const offenders: { stop: string, from: string, to: string, wait: number }[] = [];

    Object.values(matrix.cells).forEach(row => {
      Object.values(row).forEach(col => {
        Object.values(col).forEach(metric => {
          if (metric.quality === TransferQuality.BAD && metric.avgWaitTime > 25) {
            badCount++;
            offenders.push({
              stop: metric.stopName,
              from: metric.fromRouteId,
              to: metric.toRouteId,
              wait: metric.avgWaitTime
            });
          }
          if (metric.quality === TransferQuality.PERFECT) perfectCount++;
        });
      });
    });

    // Sort offenders by wait time desc
    offenders.sort((a, b) => b.wait - a.wait);

    const result = await analyzeNetwork(badCount, perfectCount, offenders.slice(0, 3));
    setAnalysis(result);
    setLoading(false);
  };

  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-slate-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          Network AI Audit
        </h3>
        <button 
          onClick={performAudit}
          disabled={loading}
          className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1 rounded border border-slate-700 transition-colors"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin"/> : "Run Audit"}
        </button>
      </div>

      {analysis ? (
        <div className="prose prose-invert prose-sm text-slate-400 max-h-40 overflow-y-auto custom-scrollbar">
          <ReactMarkdown>{analysis}</ReactMarkdown>
        </div>
      ) : (
        <div className="text-sm text-slate-600 italic">
          Click "Run Audit" to identify systemic scheduling bottlenecks.
        </div>
      )}
    </div>
  );
};

export default NetworkAnalysis;