import React from 'react';
import { MapPin } from 'lucide-react';

export default function GlobalAlerts({ incidents, selectedIncident, setSelectedIncident }) {
  const criticalCount = incidents.filter(i => i.severity === 'Critical').length;
  const mediumCount = incidents.filter(i => i.severity === 'Moderate').length;
  const lowCount = incidents.filter(i => i.severity === 'Low').length;

  return (
    <div className="glass-panel p-5 flex-1 flex flex-col overflow-hidden max-h-[500px]">
      <h2 className="text-lg font-bold mb-4 text-slate-200">Global Alerts</h2>
      
      <div className="flex justify-between gap-2 mb-4">
        <div className="bg-red-500/20 border border-red-500/50 p-2 rounded-lg flex-1 text-center shadow-[0_0_10px_rgba(239,68,68,0.2)]">
          <div className="text-red-400 font-bold text-xs uppercase tracking-wider">Critical</div>
          <div className="text-xl font-bold text-red-200">{criticalCount}</div>
        </div>
        <div className="bg-yellow-500/20 border border-yellow-500/50 p-2 rounded-lg flex-1 text-center">
          <div className="text-yellow-400 font-bold text-xs uppercase tracking-wider">Medium</div>
          <div className="text-xl font-bold text-yellow-200">{mediumCount}</div>
        </div>
        <div className="bg-green-500/20 border border-green-500/50 p-2 rounded-lg flex-1 text-center">
          <div className="text-green-400 font-bold text-xs uppercase tracking-wider">Low</div>
          <div className="text-xl font-bold text-green-200">{lowCount}</div>
        </div>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto pr-2 custom-scrollbar flex-1">
        {incidents.map(inc => (
          <div 
            key={inc.id} 
            onClick={() => setSelectedIncident(inc)}
            className={`p-4 rounded-xl cursor-pointer transition-all duration-300 border ${selectedIncident?.id === inc.id ? 'border-neon-cyan bg-neon-cyan/10 shadow-[inset_0_0_15px_rgba(6,182,212,0.1)]' : 'border-slate-700 bg-slate-800/50 hover:bg-slate-700/50'}`}
          >
            <div className="flex justify-between items-start mb-2">
              <span className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                inc.severity === 'Critical' ? 'bg-red-900/60 text-red-300 border border-red-800 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 
                inc.severity === 'Moderate' ? 'bg-yellow-900/60 text-yellow-300 border border-yellow-800' : 'bg-green-900/60 text-green-300 border border-green-800'
              }`}>
                {inc.severity}
              </span>
              <span className="text-xs text-slate-400 font-mono">Score: <span className="text-neon-cyan font-bold">{inc.priority_score}</span></span>
            </div>
            <p className="text-sm text-slate-300 mb-3 line-clamp-2 leading-relaxed">"{inc.raw_text}"</p>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 flex items-center gap-1"><MapPin size={12} className="text-neon-blue" /> {inc.location}</span>
              <span className={`font-bold tracking-wide ${inc.status === 'Assigned' ? 'text-neon-cyan' : 'text-yellow-400'}`}>
                {inc.status}
              </span>
            </div>
          </div>
        ))}
        {incidents.length === 0 && <p className="text-slate-500 text-sm italic text-center py-4">No active incidents.</p>}
      </div>
    </div>
  );
}
