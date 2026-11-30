import React from 'react';
import { Mic, BookOpen, FileText, RotateCcw, Wifi, WifiOff, Languages } from 'lucide-react';
import { formatINR } from '../utils/voiceParser';

export function TopSummaryBar({
  totalPendingCredit,
  dueTodayAmount,
  entriesTodayCount,
  isGstMode,
  onToggleGst,
  isOnline,
  queuedCount,
  onResetDemo,
}) {
  return (
    <header className="sticky top-0 z-20 bg-slate-950 text-white border-b border-slate-800 px-4 py-3 shadow-md">
      <div className="max-w-2xl mx-auto space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-lg tracking-tight text-amber-400">
              VyaparVoice
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] bg-slate-800/90 text-slate-300 px-2 py-0.5 rounded-full">
              <Languages className="w-3 h-3 text-amber-400" />
              10 Languages
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span
              className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${
                isOnline
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                  : 'bg-amber-950 text-amber-300 border border-amber-800/60'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {isOnline ? 'Online' : 'Offline'}
              {queuedCount > 0 ? ` (${queuedCount})` : ''}
            </span>

            <button
              type="button"
              onClick={onToggleGst}
              className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition ${
                isGstMode
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {isGstMode ? 'GST Mode' : 'Non-GST'}
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              title="Reset Demo Data"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-slate-900/95 border border-slate-800 rounded-xl px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Pending Credit</div>
            <div className="text-sm font-bold text-white">{formatINR(totalPendingCredit)}</div>
          </div>
          <div className="bg-slate-900/95 border border-slate-800 rounded-xl px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Due Today</div>
            <div className="text-sm font-bold text-amber-300">{formatINR(dueTodayAmount)}</div>
          </div>
          <div className="bg-slate-900/95 border border-slate-800 rounded-xl px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Entries Today</div>
            <div className="text-sm font-bold text-emerald-300">{entriesTodayCount}</div>
          </div>
        </div>
      </div>
    </header>
  );
}

export function BottomNav({ activeTab, onChangeTab }) {
  const tabs = [
    { id: 'capture', label: 'Capture', icon: Mic },
    { id: 'ledgers', label: 'Ledgers', icon: BookOpen },
    { id: 'invoices', label: 'Invoices', icon: FileText },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur border-t border-slate-200 px-2 py-1.5">
      <div className="max-w-2xl mx-auto grid grid-cols-3 gap-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center py-2 rounded-xl text-xs font-bold transition ${
                active
                  ? 'bg-slate-950 text-amber-400 shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}