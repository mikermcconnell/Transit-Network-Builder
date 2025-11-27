import React, { useRef } from 'react';
import { Upload, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { BusRoute } from '../types';
import { parseExcelSchedule } from '../utils/scheduleHelpers';
import { parsePdfSchedule } from '../utils/pdfParser';

interface Props {
  onDataLoaded: (routes: BusRoute[]) => void;
  isProcessing: boolean;
  setIsProcessing: (v: boolean) => void;
}

const UploadSection: React.FC<Props> = ({ onDataLoaded, isProcessing, setIsProcessing }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setIsProcessing(true);
    const file = e.target.files[0];
    let newRoutes: BusRoute[] = [];

    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        newRoutes = await parseExcelSchedule(file);
      } else if (file.name.endsWith('.pdf')) {
        newRoutes = await parsePdfSchedule(file);
      }
      onDataLoaded(newRoutes);
    } catch (err) {
      console.error(err);
      alert("Failed to parse file. Ensure it matches the expected format.");
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div>
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".xlsx,.xls,.pdf" 
        onChange={handleFileChange}
      />
      <button 
        onClick={() => fileInputRef.current?.click()}
        disabled={isProcessing}
        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
      >
        {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        <span>Import Schedule</span>
      </button>
      <div className="mt-1 text-[10px] text-slate-500 flex gap-2 justify-center">
        <span className="flex items-center gap-1"><FileSpreadsheet className="w-3 h-3"/> Excel</span>
        <span className="flex items-center gap-1"><FileText className="w-3 h-3"/> PDF</span>
      </div>
    </div>
  );
};

export default UploadSection;