import React, { useState, useEffect, Component } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { AlertTriangle, ServerCrash } from 'lucide-react';
import './index.css';

// Components
import Header from './components/Header';
import GlobalAlerts from './components/GlobalAlerts';
import ResourceAllocation from './components/ResourceAllocation';
import EmergencyFeed from './components/EmergencyFeed';
import InsightsWeather from './components/InsightsWeather';
import MapView from './components/MapView';
import DispatchPanel from './components/DispatchPanel';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("UI Rendering Error caught by Boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-dark-bg flex flex-col items-center justify-center text-white font-sans p-4">
          <ServerCrash size={64} className="text-red-500 mb-4 animate-pulse drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
          <h1 className="text-2xl font-bold mb-2">System Interface Malfunction</h1>
          <p className="text-slate-400 mb-6 text-center max-w-md">The Command Center UI encountered a critical rendering error. The core engine remains active.</p>
          <div className="bg-slate-900 p-4 rounded text-red-400 font-mono text-xs w-full max-w-lg overflow-auto">
            {this.state.error?.toString()}
          </div>
          <button onClick={() => window.location.reload()} className="mt-6 bg-red-900/50 hover:bg-red-600 text-white px-6 py-2 rounded font-bold border border-red-700 transition-colors shadow-[0_0_15px_rgba(239,68,68,0.4)]">
            Reboot Interface
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const socket = io('http://localhost:5000');

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const [email, setEmail] = useState('admin@system.com');
  const [password, setPassword] = useState('');

  const [incidents, setIncidents] = useState([]);
  const [resources, setResources] = useState([]);
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [flowStep, setFlowStep] = useState(0); 
  const [globalFlash, setGlobalFlash] = useState(false);
  const [dispatchLogs, setDispatchLogs] = useState({});

  const playAlertSound = (isCritical) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = isCritical ? 'square' : 'sine';
      oscillator.frequency.setValueAtTime(isCritical ? 1200 : 880, audioCtx.currentTime); 
      oscillator.frequency.exponentialRampToValueAtTime(isCritical ? 600 : 440, audioCtx.currentTime + (isCritical ? 0.8 : 0.5)); 
      
      gainNode.gain.setValueAtTime(isCritical ? 0.3 : 0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (isCritical ? 0.8 : 0.5));
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + (isCritical ? 0.8 : 0.5));
    } catch(e) { console.error("Audio error", e); }
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchData();

      socket.on('incident_update', (newIncident) => {
        setIncidents(prev => {
          const exists = prev.find(i => i.id === newIncident.id);
          if (exists) return prev.map(i => i.id === newIncident.id ? newIncident : i).sort((a, b) => b.priority_score - a.priority_score);
          return [newIncident, ...prev].sort((a, b) => b.priority_score - a.priority_score);
        });
        
        // Auto-select the newly ingested incident so the map flies to it and AI insights update
        setSelectedIncident(newIncident);
        
        const isCritical = newIncident.severity === 'Critical';
        playAlertSound(isCritical);

        if (isCritical) {
          setGlobalFlash(true);
          setTimeout(() => setGlobalFlash(false), 1000);
        }
        
        setFlowStep(3);
        setTimeout(() => setFlowStep(4), 500);
        setTimeout(() => setFlowStep(5), 1000);
        setTimeout(() => setFlowStep(0), 2000);
      });

      socket.on('resources_update', (updatedResources) => {
        setResources(updatedResources);
      });

      socket.on('dispatch_update', (data) => {
        setDispatchLogs(prev => ({ ...prev, [data.incident_id]: data.logs }));
      });

      return () => {
        socket.off('incident_update');
        socket.off('resources_update');
        socket.off('dispatch_update');
      };
    }
  }, [isLoggedIn]);

  // Auto-simulate Demo Mode
  useEffect(() => {
    let interval;
    if (demoMode) {
      // Fallback demo dataset built-in
      const scenarios = [
        "Massive fire reported at the central hospital, patients need immediate evacuation!",
        "Severe flooding in the downtown area, people stranded on cars.",
        "Building collapse on 5th avenue, multiple casualties reported.",
        "Chemical spill on the highway, hazardous fumes spreading."
      ];
      interval = setInterval(() => {
        const randomText = scenarios[Math.floor(Math.random() * scenarios.length)];
        axios.post('http://localhost:5000/api/incidents', { raw_text: randomText }).catch(console.error);
      }, 12000); // Trigger every 12 seconds
    }
    return () => clearInterval(interval);
  }, [demoMode]);

  const fetchData = async () => {
    try {
      console.log("Initiating data fetch from backend...");
      const incRes = await axios.get('http://localhost:5000/api/incidents');
      const resRes = await axios.get('http://localhost:5000/api/resources');
      console.log(`Data loaded successfully: ${incRes.data.length} incidents, ${resRes.data.length} resources`);
      setIncidents(incRes.data);
      setResources(resRes.data);
    } catch (e) {
      console.error("Critical API Fetch Failure:", e);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (email.trim() !== '' && password.trim() !== '') {
      setIsLoggedIn(true);
    } else {
      alert("Please enter both email and password.");
    }
  };

  const handleIngest = async (e) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    setLoading(true);
    setFlowStep(1);
    try {
      setTimeout(() => setFlowStep(2), 300); 
      await axios.post('http://localhost:5000/api/incidents', { raw_text: rawText });
      setRawText('');
    } catch (err) {
      console.error(err);
      setFlowStep(0);
    }
    setLoading(false);
  };

  const handleTriggerScenario = async () => {
    const criticalScenario = "MASSIVE COLLAPSE IN BENGALURU! Multiple buildings damaged near MG Road, we need immediate medical and rescue teams. Highly critical!";
    setRawText(criticalScenario);
    setLoading(true);
    setFlowStep(1);
    try {
      setTimeout(() => setFlowStep(2), 200); 
      await axios.post('http://localhost:5000/api/incidents', { raw_text: criticalScenario });
      setRawText('');
    } catch (err) {
      console.error(err);
      setFlowStep(0);
    }
    setLoading(false);
  };

  const handleOverride = async (incidentId) => {
    alert("Manual Override: Admin permission required to reassign resources for Incident #" + incidentId);
  };

  if (showWelcome && !isLoggedIn) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center text-white font-sans p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-dark-bg opacity-90"></div>
        <div className="glass-panel text-center max-w-lg p-12 relative z-10 border-neon-cyan/50 shadow-[0_0_50px_rgba(6,182,212,0.15)]">
          <AlertTriangle size={72} className="mx-auto mb-6 text-neon-cyan animate-pulse drop-shadow-[0_0_15px_rgba(6,182,212,0.8)]" />
          <h1 className="text-3xl font-bold mb-4 text-white drop-shadow-lg">
            Disaster Response Command Center
          </h1>
          <p className="text-slate-400 mb-8 leading-relaxed">
            AI-powered intelligent social media ingestion and real-time planetary resource allocation engine.
          </p>
          <button onClick={() => setShowWelcome(false)} className="bg-neon-cyan text-dark-bg px-8 py-3 rounded-lg font-bold text-lg hover:bg-cyan-400 transition-all shadow-[0_0_20px_rgba(6,182,212,0.5)]">
            Initialize System
          </button>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center text-white font-sans p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-dark-bg to-dark-bg"></div>
        <form onSubmit={handleLogin} className="glass-panel p-10 w-full max-w-md relative z-10 border-neon-cyan/30 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
          <div className="flex items-center gap-3 mb-8 justify-center">
            <AlertTriangle className="text-neon-cyan drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" size={32} />
            <h2 className="text-2xl font-bold text-white tracking-wide">System Login</h2>
          </div>
          
          <div className="mb-5">
            <label className="block text-sm text-slate-400 mb-2 font-bold uppercase tracking-wider">Operator ID</label>
            <input 
              type="email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@system.com"
              className="w-full bg-slate-900/80 border border-slate-700 p-3 rounded-lg text-white focus:border-neon-cyan focus:outline-none focus:shadow-[0_0_10px_rgba(6,182,212,0.3)] transition-all"
              required
            />
          </div>
          <div className="mb-8">
            <label className="block text-sm text-slate-400 mb-2 font-bold uppercase tracking-wider">Access Code</label>
            <input 
              type="password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-900/80 border border-slate-700 p-3 rounded-lg text-white focus:border-neon-cyan focus:outline-none focus:shadow-[0_0_10px_rgba(6,182,212,0.3)] transition-all"
              required
            />
          </div>
          <button type="submit" className="w-full bg-neon-cyan text-dark-bg p-3 rounded-lg font-bold tracking-wide hover:bg-cyan-400 transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            Establish Uplink
          </button>
        </form>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-dark-bg p-3 flex flex-col gap-3 font-sans overflow-hidden max-h-screen relative">
        
        {/* Critical Alert Flash Overlay */}
        <div className={`absolute inset-0 pointer-events-none z-50 transition-opacity duration-1000 ${globalFlash ? 'opacity-100 bg-red-600/30 shadow-[inset_0_0_150px_rgba(239,68,68,0.8)] mix-blend-screen' : 'opacity-0'}`}></div>

        <Header 
          email={email} 
          demoMode={demoMode} 
          setDemoMode={setDemoMode} 
          onLogout={() => { setIsLoggedIn(false); setShowWelcome(true); }} 
        />

        <div className="flex-1 grid grid-cols-12 gap-3 min-h-0 overflow-hidden">
          
          {/* Left Column - Global Alerts & Insights */}
          <div className="col-span-3 flex flex-col gap-3 h-full overflow-hidden">
            <GlobalAlerts 
              incidents={incidents} 
              selectedIncident={selectedIncident} 
              setSelectedIncident={setSelectedIncident} 
            />
            <InsightsWeather 
              selectedIncident={selectedIncident} 
              handleOverride={handleOverride} 
            />
          </div>

          {/* Center/Right - Map (Main Focus) & Top Right Resource Panel */}
          <div className="col-span-9 flex flex-col gap-3 h-full overflow-hidden">
            
            <div className="flex-1 grid grid-cols-12 gap-3 min-h-0">
              {/* Map is the largest element */}
              <div className="col-span-9 h-full">
                <MapView 
                  incidents={incidents} 
                  resources={resources} 
                  selectedIncident={selectedIncident} 
                />
              </div>
              
              {/* Resource Allocation + Dispatch Panel stacked on the right */}
              <div className="col-span-3 h-full flex flex-col gap-3 overflow-hidden">
                <div className="shrink-0">
                  <ResourceAllocation resources={resources} />
                </div>
                <div className="flex-1 min-h-0">
                  <DispatchPanel selectedIncident={selectedIncident} socket={socket} />
                </div>
              </div>
            </div>

            {/* Bottom Panel - Emergency Feed spanning the bottom */}
            <div className="h-[180px] shrink-0">
              <EmergencyFeed 
                rawText={rawText} 
                setRawText={setRawText} 
                loading={loading} 
                setLoading={setLoading}
                setFlowStep={setFlowStep}
                handleTriggerScenario={handleTriggerScenario}
                flowStep={flowStep}
                incidents={incidents}
              />
            </div>

          </div>

        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
