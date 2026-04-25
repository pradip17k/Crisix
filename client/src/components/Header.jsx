import React, { useState, useEffect } from 'react';
import { AlertTriangle, User, LogOut, Play, Pause, Clock, RotateCcw, Info, X } from 'lucide-react';

export default function Header({ email, demoMode, setDemoMode, onLogout }) {
  const [time, setTime] = useState(new Date());
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleReset = () => {
    if(window.confirm("Are you sure you want to reset the dashboard state for a fresh demo?")) {
      window.location.reload();
    }
  };

  return (
    <>
      <header className="glass-panel p-4 flex justify-between items-start border-neon-cyan/30 shrink-0">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-neon-cyan mb-1 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]">
            <AlertTriangle className="text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)] rounded-full" /> Disaster Response AI Engine
          </h1>
          <p className="text-slate-400 text-sm m-0 flex items-center gap-2">
            <User size={14} /> Logged in as: <strong className="text-slate-200">{email}</strong>
            <span className="mx-2 opacity-50">|</span>
            <Clock size={14} className="text-neon-purple" />
            <strong className="text-white font-mono tracking-wider">{time.toLocaleTimeString()}</strong>
          </p>
        </div>
        
        <div className="flex flex-col items-end gap-3">
          <div className="flex gap-4 text-xs bg-dark-bg p-2 px-4 rounded-lg border border-slate-700 shadow-inner">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]"></div>
              <span className="text-slate-400">AI: <span className="text-white font-bold">Active</span></span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-neon-blue shadow-[0_0_8px_#00f3ff]"></div>
              <span className="text-slate-400">Backend: <span className="text-white font-bold">Connected</span></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Mode: <span className={`font-bold drop-shadow-md transition-colors ${demoMode ? 'text-neon-purple drop-shadow-[0_0_8px_rgba(176,38,255,0.8)]' : 'text-neon-cyan'}`}>{demoMode ? 'Auto-Simulate' : 'Manual'}</span></span>
            </div>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={() => setShowInfo(true)} 
              className="flex items-center gap-2 px-3 py-2 rounded-lg font-bold border border-neon-cyan/50 bg-cyan-900/20 text-neon-cyan hover:bg-cyan-900/40 hover:shadow-[0_0_10px_rgba(6,182,212,0.4)] transition-all text-sm"
            >
              <Info size={16}/>
              System Overview
            </button>
            <button 
              onClick={handleReset} 
              className="flex items-center gap-2 px-3 py-2 rounded-lg font-bold border border-slate-700 bg-slate-900/50 text-slate-400 hover:text-white hover:bg-slate-800 transition-all text-sm"
            >
              <RotateCcw size={16}/>
              Reset
            </button>
            <button 
              onClick={() => setDemoMode(!demoMode)} 
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all ${demoMode ? 'bg-neon-purple text-white shadow-[0_0_15px_#b026ff] border border-neon-purple/50' : 'bg-slate-800 text-white hover:bg-slate-700 border border-slate-700 hover:border-slate-500'} text-sm`}
            >
              {demoMode ? <Pause size={16}/> : <Play size={16}/>}
              {demoMode ? 'Stop Simulation' : 'Start Simulation'}
            </button>
            <button 
              onClick={onLogout} 
              className="flex items-center gap-2 px-3 py-2 rounded-lg font-bold border border-slate-700 bg-slate-900/50 text-slate-400 hover:text-white hover:bg-red-900/20 hover:border-red-900/50 transition-all text-sm"
            >
              <LogOut size={16}/>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* System Overview Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-dark-bg/80 backdrop-blur-md p-4 animate-slide-in">
          <div className="glass-panel max-w-3xl w-full p-8 border-neon-cyan/40 shadow-[0_0_40px_rgba(6,182,212,0.15)] relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-2 rounded-full hover:bg-slate-800 transition-colors"
            >
              <X size={24} />
            </button>
            
            <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
              <Info className="text-neon-cyan" size={32} /> System Overview
            </h2>
            
            <div className="space-y-6 text-slate-300 text-lg leading-relaxed">
              <div className="bg-slate-800/40 p-5 rounded-xl border border-slate-700">
                <p className="mb-4">Instead of spending time reading hundreds of emergency requests manually, the system instantly identifies:</p>
                <ul className="grid grid-cols-2 gap-3 pl-2">
                  <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-neon-cyan"></div> <span className="text-white font-semibold">What the emergency is</span></li>
                  <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-neon-purple"></div> <span className="text-white font-semibold">Where it happened</span></li>
                  <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-400"></div> <span className="text-white font-semibold">How urgent it is</span></li>
                  <li className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-400"></div> <span className="text-white font-semibold">Which rescue resource should be sent</span></li>
                </ul>
              </div>

              <p>The system then converts the location into map coordinates and compares it with the available rescue resources, such as ambulances, boats, or fire trucks.</p>
              
              <p>Using severity scoring and distance calculation, it automatically assigns the nearest available suitable resource to the emergency.</p>
              
              <p>Finally, all this information is shown on a live dashboard, where responders can monitor incidents, track resources, and view priority alerts in real time.</p>
              
              <div className="mt-8 pt-6 border-t border-slate-700">
                <h3 className="text-xl font-bold text-neon-cyan mb-3">Outcome</h3>
                <p className="mb-4">With this system, emergency responders can detect emergencies faster, prioritize critical cases, and deploy resources efficiently without relying on manual coordination.</p>
                <p className="font-semibold text-white">This leads to faster response times, better resource management, and improved rescue efficiency during disasters.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
