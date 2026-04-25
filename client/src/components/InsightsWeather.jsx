import React from 'react';
import { AlertCircle, CloudRain, Wind, Thermometer, BrainCircuit } from 'lucide-react';

export default function InsightsWeather({ selectedIncident, handleOverride }) {
  return (
    <div className="flex flex-col gap-3 h-full">
      
      {/* Weather Widget */}
      <div className="glass-panel p-3">
        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Live Environment Data</h3>
        <div className="flex justify-between items-center bg-slate-800/40 p-2 rounded-lg border border-slate-700/50">
          <div className="flex items-center gap-1.5">
            <Thermometer size={14} className="text-orange-400 drop-shadow-[0_0_5px_rgba(251,146,60,0.8)]" />
            <span className="text-sm font-bold">28°C</span>
          </div>
          <div className="flex items-center gap-1.5 border-l border-slate-700 pl-3">
            <CloudRain size={14} className="text-blue-400 drop-shadow-[0_0_5px_rgba(96,165,250,0.8)]" />
            <span className="text-xs text-slate-300">75%</span>
          </div>
          <div className="flex items-center gap-1.5 border-l border-slate-700 pl-3">
            <Wind size={14} className="text-slate-400" />
            <span className="text-xs text-slate-300">12 km/h</span>
          </div>
        </div>
      </div>

      {/* AI Insights Panel */}
      {selectedIncident ? (
        <div className="glass-panel p-4 flex-1 flex flex-col border-neon-purple/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-neon-purple/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
          
          <div className="flex justify-between items-start mb-3 relative z-10">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
              <BrainCircuit size={16} className="text-neon-purple shadow-[0_0_10px_rgba(176,38,255,0.6)] rounded-full" />
              AI Cognitive Analysis
            </h2>
            <button onClick={() => handleOverride(selectedIncident.id)} className="bg-red-900/30 hover:bg-red-900/60 text-red-300 px-2 py-0.5 rounded text-[10px] font-bold border border-red-800 transition-all shadow-[0_0_10px_rgba(239,68,68,0.2)] hover:shadow-[0_0_15px_rgba(239,68,68,0.5)]">
              Override
            </button>
          </div>
          
          <div className="flex flex-col gap-2 flex-1 relative z-10">
            <div className="bg-dark-bg/80 p-2.5 rounded-lg border border-slate-700/50 shadow-inner">
              <div className="flex justify-between items-center mb-1">
                <h3 className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Semantic Extraction</h3>
                <span className="text-[9px] text-neon-cyan font-mono bg-neon-cyan/10 px-1 rounded">Conf: 98%</span>
              </div>
              <p className="text-xs text-slate-300 italic leading-tight">"{selectedIncident.ai_explanation || 'No explanation provided by AI.'}"</p>
            </div>
            
            <div className="bg-dark-bg/80 p-2.5 rounded-lg border border-slate-700/50 shadow-inner flex-1 flex flex-col justify-center relative">
              {selectedIncident.image_data && (
                <div className="absolute top-2 right-2 bg-neon-cyan/20 border border-neon-cyan/50 text-neon-cyan text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded flex items-center gap-1 shadow-[0_0_8px_rgba(6,182,212,0.4)]">
                  Image Verified Incident
                </div>
              )}
              <h3 className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Priority Calculation Vector</h3>
              <div className="text-xs text-slate-300 flex flex-col gap-2">
                {(() => {
                  try {
                    if (!selectedIncident.priority_breakdown) return <span className="text-[10px] italic text-slate-500">Vector data unavailable</span>;
                    const breakdown = JSON.parse(selectedIncident.priority_breakdown);
                    return (
                      <>
                        <div>
                          <div className="flex justify-between text-[10px] mb-0.5"><span className="text-slate-400">Severity Match</span> <span className="font-mono text-white">{breakdown.severity_weight || 0}/50</span></div>
                          <div className="w-full bg-slate-800 rounded-full h-1"><div className="bg-red-500 h-1 rounded-full shadow-[0_0_5px_rgba(239,68,68,0.8)]" style={{width: `${((breakdown.severity_weight || 0) / 50) * 100}%`}}></div></div>
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] mb-0.5"><span className="text-slate-400">Human Impact Risk</span> <span className="font-mono text-white">{breakdown.people_weight || 0}/40</span></div>
                          <div className="w-full bg-slate-800 rounded-full h-1"><div className="bg-orange-500 h-1 rounded-full shadow-[0_0_5px_rgba(249,115,22,0.8)]" style={{width: `${((breakdown.people_weight || 0) / 40) * 100}%`}}></div></div>
                        </div>
                        {(breakdown.visual_evidence_boost || 0) > 0 && (
                          <div>
                            <div className="flex justify-between text-[10px] mb-0.5"><span className="text-neon-cyan">Visual Evidence Boost</span> <span className="font-mono text-neon-cyan">+{breakdown.visual_evidence_boost}</span></div>
                            <div className="w-full bg-slate-800 rounded-full h-1"><div className="bg-neon-cyan h-1 rounded-full shadow-[0_0_5px_rgba(6,182,212,0.8)]" style={{width: '100%'}}></div></div>
                          </div>
                        )}
                        {(breakdown.crowd_control_boost || 0) > 0 && (
                          <div>
                            <div className="flex justify-between text-[10px] mb-0.5"><span className="text-neon-purple">Crowd Control Priority</span> <span className="font-mono text-neon-purple">+{breakdown.crowd_control_boost}</span></div>
                            <div className="w-full bg-slate-800 rounded-full h-1"><div className="bg-neon-purple h-1 rounded-full shadow-[0_0_5px_rgba(176,38,255,0.8)]" style={{width: '100%'}}></div></div>
                          </div>
                        )}
                        <div className="flex justify-between items-center border-t border-slate-700/50 pt-2 mt-1">
                          <span className="font-bold text-slate-200 text-xs">Total Assigned Score</span> 
                          <span className="font-mono text-neon-purple font-bold text-lg drop-shadow-[0_0_8px_rgba(176,38,255,0.8)]">{breakdown.total || 0}</span>
                        </div>
                        {breakdown.nearest_distance_km !== undefined && (
                          <div className="flex flex-col border-t border-slate-700/50 pt-1 mt-1 text-[10px]">
                            <div className="flex justify-between items-center">
                              <span className="text-slate-400">Nearest Dispatch</span> 
                              <span className="font-mono text-neon-cyan">{breakdown.nearest_distance_km} km / {breakdown.nearest_eta_min} min</span>
                            </div>
                            {["Flood", "Landslide", "Earthquake", "Fire", "Road Accident", "Building Collapse", "Storm", "Industrial Hazard"].includes(selectedIncident.category) && (
                              <div className="text-orange-400 italic mt-1 font-bold text-right drop-shadow-[0_0_5px_rgba(249,115,22,0.5)]">
                                Centralized Deployment from Bengaluru HQ
                              </div>
                            )}
                          </div>
                        )}
                        {breakdown.hq_distance_km !== undefined && (
                          <div className="flex justify-between items-center border-t border-slate-700/50 pt-1 mt-1 text-[10px]">
                            <span className="text-slate-400">HQ Intel Link</span> 
                            <span className="font-mono text-orange-400">{breakdown.hq_distance_km} km / {breakdown.hq_eta_min} min</span>
                          </div>
                        )}
                      </>
                    );
                  } catch (e) {
                    return <span className="text-[10px] italic text-slate-500">Vector data corrupted</span>;
                  }
                })()}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel p-4 flex-1 flex flex-col items-center justify-center border-dashed border-slate-600/50 opacity-70">
          <BrainCircuit size={24} className="text-slate-600 mb-2" />
          <p className="text-slate-500 text-[10px] uppercase tracking-wider text-center max-w-[150px]">Awaiting target selection for AI analysis</p>
        </div>
      )}

      {/* Quick Actions */}
      <div className="glass-panel p-2 flex gap-2 border-neon-blue/20">
        <button className="flex-1 bg-slate-800/80 hover:bg-neon-blue/20 hover:border-neon-blue/50 border border-slate-700 text-slate-300 hover:text-white text-[10px] font-bold uppercase tracking-wider py-2 rounded transition-all">Alert Comms</button>
        <button className="flex-1 bg-slate-800/80 hover:bg-neon-cyan/20 hover:border-neon-cyan/50 border border-slate-700 text-slate-300 hover:text-white text-[10px] font-bold uppercase tracking-wider py-2 rounded transition-all">Generate Report</button>
      </div>

    </div>
  );
}
