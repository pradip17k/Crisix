import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, User, Cpu, Activity, Database, Server, Radio, ImageIcon, X } from 'lucide-react';
import axios from 'axios';
import ImageUploader from './ImageUploader';

export default function EmergencyFeed({ rawText, setRawText, loading, setLoading, setFlowStep, handleTriggerScenario, flowStep, incidents }) {
  const [imageData, setImageData] = useState(null);
  const [previewImage, setPreviewImage] = useState(null); // For feed full-screen modal
  
  const flowSteps = [
    { id: 1, label: 'User Input', icon: User },
    { id: 2, label: 'AI Processing', icon: Cpu },
    { id: 3, label: 'Priority Engine', icon: Activity },
    { id: 4, label: 'Resource Alloc', icon: Database },
    { id: 5, label: 'Dashboard', icon: Server }
  ];

  const feedRef = useRef(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [incidents]);

  const handleIngest = async (e) => {
    e.preventDefault();
    if (!rawText.trim() && !imageData) return;
    setLoading(true);
    setFlowStep(1);
    try {
      setTimeout(() => setFlowStep(2), 300); 
      await axios.post('http://localhost:5000/api/incidents', { 
        raw_text: rawText,
        image_data: imageData 
      });
      setRawText('');
      setImageData(null);
    } catch (err) {
      console.error(err);
      setFlowStep(0);
    }
    setLoading(false);
  };

  return (
    <>
      <div className="glass-panel p-4 flex gap-4 h-full">
        {/* Left Input Side */}
        <div className="flex-[2] flex flex-col gap-3 border-r border-slate-700/50 pr-4">
          <div className="flex justify-between items-center">
            <h2 className="text-md font-bold text-slate-200 flex items-center gap-2">
              <Radio size={16} className="text-neon-purple animate-pulse" /> Emergency Ingestion
            </h2>
            
            <div className="hidden lg:flex items-center bg-slate-800/50 backdrop-blur px-3 py-1.5 rounded-full border border-slate-700">
              {flowSteps.map((step, index) => {
                const isActive = flowStep === step.id;
                const Icon = step.icon;
                return (
                  <React.Fragment key={step.id}>
                    <div className={`flex items-center gap-1.5 transition-all duration-300 ${isActive ? 'opacity-100 scale-110' : 'opacity-40'}`}>
                      <div className={`p-1 rounded-full ${isActive ? 'bg-neon-cyan text-dark-bg shadow-[0_0_10px_rgba(6,182,212,0.8)]' : 'bg-slate-700 text-white'}`}>
                        <Icon size={12} />
                      </div>
                      <span className={`text-[9px] uppercase tracking-wider font-bold ${isActive ? 'text-neon-cyan' : 'text-slate-400'}`}>{step.label}</span>
                    </div>
                    {index < flowSteps.length - 1 && (
                      <ArrowRight size={12} className={`mx-1.5 ${isActive ? 'text-slate-400' : 'text-slate-600 opacity-40'}`} />
                    )}
                  </React.Fragment>
                )
              })}
            </div>
          </div>

          <form onSubmit={handleIngest} className="flex flex-col gap-2 flex-1">
            <div className="flex gap-2 flex-1">
              <ImageUploader imageData={imageData} setImageData={setImageData} />
              <textarea 
                value={rawText}
                onChange={e => setRawText(e.target.value)}
                placeholder="Enter social media post or emergency text..."
                className="bg-dark-bg border border-slate-700 p-2.5 rounded-lg text-white focus:outline-none focus:border-neon-cyan focus:shadow-[0_0_10px_rgba(6,182,212,0.3)] transition-all resize-none flex-1 text-sm custom-scrollbar"
              />
            </div>
            
            <div className="flex gap-2">
              <button type="submit" disabled={loading} className="flex-1 bg-neon-cyan text-dark-bg py-2 rounded-lg font-bold shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:bg-cyan-400 hover:shadow-[0_0_20px_rgba(6,182,212,0.6)] transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                {loading ? 'Processing AI...' : 'Process Report'}
              </button>
              <button type="button" onClick={handleTriggerScenario} className="bg-slate-800 hover:bg-neon-purple hover:text-white hover:shadow-[0_0_15px_rgba(176,38,255,0.4)] text-slate-300 py-2 px-4 rounded-lg font-bold border border-slate-600 hover:border-neon-purple transition-all text-sm">
                Trigger Critical
              </button>
            </div>
          </form>
        </div>

        {/* Right Feed Side */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          <div className="absolute top-0 w-full h-4 bg-gradient-to-b from-panel-bg to-transparent z-10 pointer-events-none"></div>
          <div className="absolute bottom-0 w-full h-8 bg-gradient-to-t from-panel-bg to-transparent z-10 pointer-events-none"></div>
          
          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 pl-1">Live Intercepts</h3>
          
          <div ref={feedRef} className="flex flex-col gap-2 overflow-y-auto custom-scrollbar flex-1 pb-4 scroll-smooth">
            {incidents && incidents.length > 0 ? incidents.map((inc, i) => (
              <div key={`${inc.id}-${i}`} className="animate-slide-in bg-slate-800/40 p-2 rounded border border-slate-700/50 flex flex-col gap-1.5 items-start opacity-80 hover:opacity-100 transition-opacity">
                <div className="flex gap-2 items-start w-full">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${inc.severity === 'Critical' ? 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.8)]' : 'bg-yellow-500 shadow-[0_0_5px_rgba(234,179,8,0.8)]'}`}></div>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-tight flex-1">"{inc.raw_text}"</p>
                </div>
                <div className="flex gap-2 text-[9px] mt-1 ml-3.5 flex-wrap">
                  <span className="bg-slate-700/80 text-slate-300 px-1.5 py-0.5 rounded border border-slate-600 shadow-sm">{inc.category || 'Unknown'}</span>
                  {(() => {
                    try {
                      if (!inc.assigned_resource_ids) return null;
                      const ids = JSON.parse(inc.assigned_resource_ids);
                      if (ids && ids.length > 0) {
                        const hasPolice = ["Flood", "Landslide", "Earthquake", "Fire", "Road Accident", "Building Collapse", "Storm", "Industrial Hazard"].includes(inc.category);
                        const hasRescue = ["Flood", "Landslide", "Earthquake", "Building Collapse"].includes(inc.category);
                        
                        return (
                          <>
                            <span className="bg-neon-cyan/20 text-neon-cyan px-1.5 py-0.5 rounded border border-neon-cyan/30 shadow-[0_0_5px_rgba(6,182,212,0.3)]">{ids.length} Units Deployed</span>
                            {hasPolice && (
                              <span className="bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded border border-purple-500/30 shadow-[0_0_5px_rgba(168,85,247,0.3)] flex items-center gap-1">
                                Police Secured
                              </span>
                            )}
                            {inc.priority_breakdown && (() => {
                              try {
                                const pb = JSON.parse(inc.priority_breakdown);
                                if (pb.nearest_distance_km !== undefined) {
                                  return (
                                    <div className="w-full flex flex-col gap-0.5 mt-1">
                                      {hasPolice && (
                                        <span className="text-purple-300 italic text-[8px]">
                                          <span className="font-bold text-purple-400">HQ COMMS:</span> Police units dispatched from Bengaluru HQ ({pb.nearest_distance_km} km)
                                        </span>
                                      )}
                                      {hasRescue && (
                                        <span className="text-cyan-300 italic text-[8px]">
                                          <span className="font-bold text-neon-cyan">HQ COMMS:</span> Rescue teams en route from central command ({pb.nearest_eta_min} mins)
                                        </span>
                                      )}
                                      {!hasPolice && !hasRescue && (
                                        <span className="text-slate-400 italic text-[8px]">
                                          Nearest unit dispatched ({pb.nearest_distance_km} km away, ETA: {pb.nearest_eta_min} mins)
                                        </span>
                                      )}
                                      
                                      {/* Intelligence Flow Feed Message */}
                                      {pb.hq_distance_km !== undefined && (
                                        <span className="text-orange-400 italic text-[8px] mt-1 border-t border-slate-700/50 pt-0.5">
                                          <span className="font-bold">INTEL ROUTED:</span> Incident data transmitted to Bengaluru HQ ({pb.hq_distance_km} km link). Central command notified and coordinating response.
                                        </span>
                                      )}
                                    </div>
                                  );
                                }
                              } catch(e) {}
                              return null;
                            })()}
                          </>
                        );
                      }
                    } catch(e) { return null; }
                    return null;
                  })()}
                </div>
                {inc.image_data && (
                  <div 
                    className="ml-3.5 mt-1 relative w-16 h-10 rounded border border-slate-600 overflow-hidden cursor-pointer hover:border-neon-cyan transition-colors group"
                    onClick={() => setPreviewImage(inc.image_data)}
                  >
                    <img src={inc.image_data} className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" alt="Evidence" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/40">
                      <ImageIcon size={12} className="text-white" />
                    </div>
                  </div>
                )}
              </div>
            )) : (
              <div className="text-xs text-slate-500 italic p-2">Monitoring comms channels...</div>
            )}
          </div>
        </div>
      </div>

      {/* Feed Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-slide-in" onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-4xl max-h-screen" onClick={e => e.stopPropagation()}>
            <button 
              className="absolute -top-10 right-0 text-white hover:text-neon-cyan transition-colors bg-slate-800/50 rounded-full p-2"
              onClick={() => setPreviewImage(null)}
            >
              <X size={24} />
            </button>
            <img src={previewImage} alt="Full screen evidence" className="max-w-full max-h-[85vh] rounded-lg border border-slate-600 shadow-2xl" />
          </div>
        </div>
      )}
    </>
  );
}
