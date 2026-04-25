import React, { useState, useEffect, useRef } from 'react';
import { 
  Radio, Mail, Phone, CheckCircle2, XCircle, Clock, 
  RefreshCw, Building2, Shield, Siren, Truck, Heart, 
  ChevronDown, ChevronUp, Zap, AlertTriangle, Wifi, Send
} from 'lucide-react';

const AGENCY_CONFIG = {
  'Police':     { icon: Shield,    color: '#a78bfa', bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.25)' },
  'Ambulance':  { icon: Truck,     color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.25)' },
  'Hospital':   { icon: Heart,     color: '#fb923c', bg: 'rgba(251,146,60,0.08)',  border: 'rgba(251,146,60,0.25)'  },
  'Fire':       { icon: Siren,     color: '#facc15', bg: 'rgba(250,204,21,0.08)',  border: 'rgba(250,204,21,0.25)'  },
  'NDRF':       { icon: Shield,    color: '#34d399', bg: 'rgba(52,211,153,0.08)',  border: 'rgba(52,211,153,0.25)'  },
  'Municipal':  { icon: Building2, color: '#60a5fa', bg: 'rgba(96,165,250,0.08)',  border: 'rgba(96,165,250,0.25)'  },
  'State Govt': { icon: Building2, color: '#c084fc', bg: 'rgba(192,132,252,0.08)', border: 'rgba(192,132,252,0.25)' },
};

const CHANNEL_ICON = {
  'sms':   { icon: Phone, label: 'SMS',   color: '#22d3ee' },
  'email': { icon: Mail,  label: 'Email', color: '#a78bfa' },
};

const STATUS_CONFIG = {
  'sent':   { icon: CheckCircle2, color: '#4ade80', label: 'Delivered' },
  'failed': { icon: XCircle,      color: '#f87171', label: 'Failed' },
  'pending':{ icon: Clock,        color: '#fbbf24', label: 'Pending' },
};

export default function DispatchPanel({ selectedIncident, socket }) {
  const [logs, setLogs] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showContacts, setShowContacts] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [liveLog, setLiveLog] = useState(null); // Currently animating log entry
  const [flashId, setFlashId] = useState(null); // ID of log entry to flash
  const scrollRef = useRef(null);

  // Listen for real-time dispatch events
  useEffect(() => {
    if (!socket) return;
    
    socket.on('dispatch_started', (data) => {
      if (data.incident_id === selectedIncident?.id) {
        setDispatching(true);
        setLogs([]); // Clear old logs for fresh animation
      }
    });

    socket.on('dispatch_live', (data) => {
      if (data.incident_id === selectedIncident?.id && data.log) {
        setLiveLog(data.log);
        setFlashId(data.log.id);
        setLogs(prev => {
          const exists = prev.find(l => l.id === data.log.id);
          if (exists) return prev;
          return [...prev, data.log];
        });
        // Clear flash after animation
        setTimeout(() => setFlashId(null), 800);
        // Auto-scroll
        setTimeout(() => {
          scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
        }, 100);
      }
    });

    socket.on('dispatch_complete', (data) => {
      if (data.incident_id === selectedIncident?.id) {
        setDispatching(false);
        setLiveLog(null);
      }
    });

    socket.on('dispatch_update', (data) => {
      if (data.incident_id === selectedIncident?.id) {
        setLogs(data.logs);
        setDispatching(false);
      }
    });

    return () => {
      socket.off('dispatch_started');
      socket.off('dispatch_live');
      socket.off('dispatch_complete');
      socket.off('dispatch_update');
    };
  }, [selectedIncident?.id, socket]);

  // Fetch logs when incident changes
  useEffect(() => {
    if (selectedIncident?.id) {
      fetchLogs(selectedIncident.id);
    } else {
      setLogs([]);
      setDispatching(false);
    }
  }, [selectedIncident?.id]);

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchLogs = async (incidentId) => {
    try {
      setLoading(true);
      const res = await fetch(`http://localhost:5000/api/dispatch/logs?incident_id=${incidentId}`);
      const data = await res.json();
      setLogs(data);
    } catch (e) {
      console.error("Failed to fetch dispatch logs:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/dispatch/contacts');
      const data = await res.json();
      setContacts(data);
    } catch (e) {
      console.error("Failed to fetch contacts:", e);
    }
  };

  const handleResend = async () => {
    if (!selectedIncident?.id) return;
    setResending(true);
    try {
      await fetch(`http://localhost:5000/api/dispatch/resend/${selectedIncident.id}`, { method: 'POST' });
      setTimeout(() => fetchLogs(selectedIncident.id), 1500);
    } catch (e) {
      console.error("Re-dispatch failed:", e);
    } finally {
      setTimeout(() => setResending(false), 2000);
    }
  };

  const sentCount = logs.filter(l => l.status === 'sent').length;
  const failedCount = logs.filter(l => l.status === 'failed').length;
  const simulatedCount = logs.filter(l => l.simulated).length;
  const totalContacts = contacts.filter(c => c.active).length;

  return (
    <div className="glass-panel p-4 flex flex-col border-neon-cyan/20 h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Radio size={14} className="text-neon-cyan" />
            {dispatching && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-400 rounded-full animate-ping" />
            )}
          </div>
          <h2 className="text-xs font-bold text-slate-200 tracking-widest uppercase">Auto Dispatch</h2>
          
          {/* Simulation Badge */}
          <span className="bg-amber-500/15 text-amber-400 text-[8px] font-bold px-1.5 py-0.5 rounded border border-amber-500/30 tracking-wider">
            DEMO
          </span>
        </div>

        {selectedIncident && !dispatching && (
          <button
            onClick={handleResend}
            disabled={resending}
            className="flex items-center gap-1 bg-neon-cyan/10 hover:bg-neon-cyan/25 text-neon-cyan text-[9px] font-bold px-2 py-1 rounded border border-neon-cyan/30 hover:border-neon-cyan/60 transition-all disabled:opacity-50 hover:shadow-[0_0_10px_rgba(0,243,255,0.2)]"
          >
            <RefreshCw size={9} className={resending ? 'animate-spin' : ''} />
            {resending ? 'Sending...' : 'Re-dispatch'}
          </button>
        )}
      </div>

      {/* Live Dispatch Status Bar */}
      {dispatching && (
        <div className="mb-3 bg-green-900/20 border border-green-500/30 rounded-lg px-3 py-2 flex items-center gap-2 animate-pulse">
          <Wifi size={12} className="text-green-400 animate-pulse" />
          <span className="text-[10px] text-green-300 font-medium flex-1">
            Dispatching alerts to emergency services...
          </span>
          <span className="text-[10px] text-green-400 font-bold">{logs.length} sent</span>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-1.5 mb-3">
        <div className="bg-slate-800/30 rounded-lg p-1.5 text-center border border-slate-700/40">
          <div className="text-[8px] text-slate-500 uppercase tracking-wider">Registry</div>
          <div className="text-sm font-bold text-slate-300">{totalContacts}</div>
        </div>
        <div className="bg-green-900/15 rounded-lg p-1.5 text-center border border-green-500/20">
          <div className="text-[8px] text-green-400/70 uppercase tracking-wider">Sent</div>
          <div className="text-sm font-bold text-green-400">{sentCount}</div>
        </div>
        <div className="bg-amber-900/15 rounded-lg p-1.5 text-center border border-amber-500/20">
          <div className="text-[8px] text-amber-400/70 uppercase tracking-wider">Sim</div>
          <div className="text-sm font-bold text-amber-400">{simulatedCount}</div>
        </div>
      </div>

      {/* Dispatch Log Feed */}
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        {!selectedIncident ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-slate-600">
              <Radio size={20} className="mx-auto mb-2 opacity-30" />
              <p className="text-[10px]">Select an incident to view dispatches</p>
            </div>
          </div>
        ) : loading && logs.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <RefreshCw size={16} className="text-slate-500 animate-spin" />
          </div>
        ) : logs.length === 0 && !dispatching ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-slate-600">
              <Send size={18} className="mx-auto mb-2 opacity-30" />
              <p className="text-[10px]">No dispatches yet</p>
              <button onClick={handleResend} className="mt-1.5 text-[9px] text-neon-cyan hover:text-cyan-300 underline">
                Send now
              </button>
            </div>
          </div>
        ) : (
          <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-1">
            {logs.map((log) => {
              const agencyCfg = AGENCY_CONFIG[log.agency] || AGENCY_CONFIG['Municipal'];
              const AgencyIcon = agencyCfg.icon;
              const statusCfg = STATUS_CONFIG[log.status] || STATUS_CONFIG['pending'];
              const StatusIcon = statusCfg.icon;
              const channelCfg = CHANNEL_ICON[log.channel] || CHANNEL_ICON['sms'];
              const ChannelIcon = channelCfg.icon;
              const isFlashing = flashId === log.id;

              return (
                <div
                  key={log.id}
                  style={{ 
                    borderColor: isFlashing ? agencyCfg.color : agencyCfg.border,
                    background: isFlashing ? `${agencyCfg.bg.replace('0.08', '0.25')}` : agencyCfg.bg,
                    boxShadow: isFlashing ? `0 0 12px ${agencyCfg.color}33` : 'none',
                  }}
                  className={`rounded-lg border p-2 transition-all duration-500 ${isFlashing ? 'scale-[1.02]' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    {/* Agency Icon */}
                    <div 
                      className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                      style={{ background: `${agencyCfg.color}22` }}
                    >
                      <AgencyIcon size={10} style={{ color: agencyCfg.color }} />
                    </div>

                    {/* Contact Info */}
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] text-slate-300 truncate font-medium leading-tight">
                        {log.contact_name}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <ChannelIcon size={8} style={{ color: channelCfg.color }} />
                        <span className="text-[8px] text-slate-500 truncate">{log.recipient}</span>
                      </div>
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-1 shrink-0">
                      <StatusIcon size={10} style={{ color: statusCfg.color }} />
                      {log.simulated ? (
                        <span className="text-[7px] bg-amber-500/20 text-amber-400 px-1 py-px rounded font-bold tracking-wider">SIM</span>
                      ) : (
                        <span className="text-[8px] font-bold" style={{ color: statusCfg.color }}>{statusCfg.label}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Dispatching Skeleton */}
            {dispatching && (
              <div className="rounded-lg border border-dashed border-slate-600/50 p-2 animate-pulse">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-slate-700/50" />
                  <div className="flex-1">
                    <div className="h-2.5 bg-slate-700/50 rounded w-3/4 mb-1" />
                    <div className="h-2 bg-slate-700/30 rounded w-1/2" />
                  </div>
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-ping" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Contact Registry Toggle */}
      <div className="border-t border-slate-700/30 pt-2 mt-2">
        <button
          onClick={() => setShowContacts(!showContacts)}
          className="text-[9px] text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1 w-full"
        >
          <Zap size={9} />
          <span>{showContacts ? 'Hide' : 'View'} Contact Registry ({totalContacts})</span>
          {showContacts ? <ChevronUp size={9} className="ml-auto" /> : <ChevronDown size={9} className="ml-auto" />}
        </button>
        
        {showContacts && (
          <div className="mt-2 space-y-0.5 max-h-[100px] overflow-y-auto custom-scrollbar pr-1">
            {contacts.filter(c => c.active).map(contact => {
              const cfg = AGENCY_CONFIG[contact.agency] || AGENCY_CONFIG['Municipal'];
              const Icon = cfg.icon;
              const channels = (contact.channels || '').split(',').map(c => c.trim());
              
              return (
                <div key={contact.id} className="flex items-center gap-1.5 bg-slate-800/20 rounded px-2 py-1 border border-slate-700/20">
                  <Icon size={9} style={{ color: cfg.color }} />
                  <span className="text-[9px] text-slate-400 truncate flex-1">{contact.name}</span>
                  <div className="flex gap-0.5">
                    {channels.map(ch => {
                      const chCfg = CHANNEL_ICON[ch];
                      if (!chCfg) return null;
                      const ChIcon = chCfg.icon;
                      return <ChIcon key={ch} size={8} style={{ color: chCfg.color }} className="opacity-60" />;
                    })}
                  </div>
                  <span className={`text-[7px] px-1 rounded font-bold ${
                    contact.min_severity === 'Critical' ? 'bg-red-500/15 text-red-400' :
                    contact.min_severity === 'Moderate' ? 'bg-yellow-500/15 text-yellow-400' :
                    'bg-green-500/15 text-green-400'
                  }`}>
                    {contact.min_severity === 'Critical' ? 'CRIT' : contact.min_severity === 'Moderate' ? 'MOD' : 'LOW'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
