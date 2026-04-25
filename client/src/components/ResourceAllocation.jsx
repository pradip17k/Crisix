import React from 'react';
import { Truck, ShieldPlus, Tent, Waves, ShieldAlert, Shield, HardHat, Siren, Building2, Anchor } from 'lucide-react';

const RESOURCE_ICONS = {
  'Ambulance': Truck,
  'Fire Truck': Siren,
  'Rescue Boat': Waves,
  'NDRF Team': ShieldAlert,
  'Evacuation Team': ShieldPlus,
  'Police Unit': Shield,
  'Medical Unit': Building2,
  'Structural Engineer': HardHat,
  'Excavator': Truck,
  'Crane': Anchor,
  'Relief Camp': Tent
};

export default function ResourceAllocation({ resources }) {
  const deployed = resources.filter(r => r.status === 'Busy').length;
  const standby = resources.filter(r => r.status === 'Available').length;
  const total = resources.length;
  const deployedPercent = total === 0 ? 0 : Math.round((deployed / total) * 100);

  // Group resources by type
  const groupedResources = resources.reduce((acc, res) => {
    if (!acc[res.type]) acc[res.type] = { type: res.type, total: 0, available: 0, busy: 0 };
    acc[res.type].total++;
    if (res.status === 'Available') acc[res.type].available++;
    else acc[res.type].busy++;
    return acc;
  }, {});

  const resourceGroups = Object.values(groupedResources).sort((a, b) => {
    // Keep Police near the top
    if (a.type === 'Police Unit') return -1;
    if (b.type === 'Police Unit') return 1;
    return b.total - a.total;
  });

  return (
    <div className="glass-panel p-5 flex flex-col h-full border-neon-cyan/20">
      <h2 className="text-lg font-bold mb-4 text-slate-200">Resource Allocation</h2>
      
      <div className="flex flex-col gap-4 flex-1">
        
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700 hover:border-neon-blue/50 transition-colors shadow-inner flex flex-col items-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Deployed Units</div>
            <div className="text-3xl font-bold text-neon-blue drop-shadow-[0_0_8px_rgba(0,243,255,0.5)]">{deployed}</div>
          </div>
          <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700 hover:border-green-500/50 transition-colors shadow-inner flex flex-col items-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Standby Units</div>
            <div className="text-3xl font-bold text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]">{standby}</div>
          </div>
        </div>

        <div className="flex-1 mt-2">
          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">Fleet Readiness</h3>
          <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
            {resourceGroups.map(group => {
              const Icon = RESOURCE_ICONS[group.type] || Truck;
              const isPolice = group.type === 'Police Unit';
              const cardClass = isPolice 
                ? "bg-purple-900/20 p-2.5 rounded-lg border border-purple-500/50 flex flex-col gap-1.5 hover:bg-purple-900/40 hover:border-neon-purple hover:shadow-[0_0_15px_rgba(176,38,255,0.4)] transition-all transform hover:scale-[1.02]"
                : "bg-slate-800/30 p-2.5 rounded-lg border border-slate-700/50 flex flex-col gap-1.5 hover:bg-slate-800 transition-colors";
                
              return (
                <div key={group.type} className={cardClass}>
                  <div className="flex items-center gap-2">
                    <Icon size={14} className={isPolice ? "text-neon-purple drop-shadow-[0_0_5px_rgba(176,38,255,0.8)]" : "text-slate-400"} />
                    <span className={`text-xs font-bold truncate ${isPolice ? "text-purple-200" : "text-slate-300"}`}>{group.type}</span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span className={isPolice ? "text-purple-300/70" : "text-slate-500"}>Total: {group.total}</span>
                    <div className="flex gap-1.5">
                      <span className="text-green-400 font-bold" title="Available">{group.available}</span>
                      <span className="text-slate-600">|</span>
                      <span className={isPolice ? "text-neon-purple font-bold" : "text-neon-cyan font-bold"} title="Deployed">{group.busy}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
