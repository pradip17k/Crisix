import React, { useRef, useEffect, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Loader2 } from 'lucide-react';

export default function MapView({ incidents, resources, selectedIncident }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markersRef = useRef([]);
  
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    if (map.current) return;

    try {
      // MapLibre doesn't require a token for open styles like CartoDB
      map.current = new maplibregl.Map({
        container: mapContainer.current,
        style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
        center: [78.9629, 20.5937],
        zoom: 4.5,
        pitch: 55,
        bearing: -15,
        antialias: true
      });

      const currentMap = map.current;

      currentMap.on('load', () => {
        // Force resize to fix common React 0x0 container height bug
        currentMap.resize();
        setMapLoaded(true);
      });

      currentMap.on('style.load', () => {
        const el = document.createElement('div');
        el.className = 'bengaluru-marker';
        el.innerHTML = `
          <div class="flex flex-col items-center cursor-pointer group">
            <div class="bg-slate-900/90 text-orange-400 px-2 py-1 rounded border border-orange-500/50 mb-1 whitespace-nowrap text-xs font-bold shadow-[0_0_15px_rgba(249,115,22,0.6)]">Bengaluru Central HQ</div>
            <div class="w-8 h-8 bg-orange-500 rounded-full animate-massive-pulse absolute mt-6"></div>
            <div class="w-4 h-4 bg-orange-400 rounded-full shadow-[0_0_25px_10px_rgba(249,115,22,0.8)] relative z-10 border-2 border-white mt-2"></div>
          </div>
        `;

        new maplibregl.Marker({ element: el })
          .setLngLat([77.5946, 12.9716])
          .addTo(currentMap);

        setTimeout(() => {
          currentMap.flyTo({
            center: [77.5946, 12.9716],
            zoom: 9.5,
            pitch: 75,
            bearing: -25,
            speed: 0.4,
            curve: 1.2,
            essential: true
          });
        }, 1500);
      });

    } catch (err) {
      console.error("Map initialization failed:", err);
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (selectedIncident && map.current && selectedIncident.lat && mapLoaded) {
      map.current.flyTo({
        center: [selectedIncident.lng, selectedIncident.lat],
        zoom: 15,
        pitch: 65,
        bearing: -30,
        duration: 2500,
        essential: true
      });
    }
  }, [selectedIncident, mapLoaded]);

  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    const getCategoryColor = (category) => {
      if (['Fire', 'Industrial Hazard', 'Building Collapse'].includes(category)) return 'bg-red-500 shadow-[0_0_10px_3px_rgba(239,68,68,0.8)]';
      if (['Flood', 'Storm', 'Cyclone'].includes(category)) return 'bg-blue-500 shadow-[0_0_10px_3px_rgba(59,130,246,0.8)]';
      if (['Earthquake', 'Landslide'].includes(category)) return 'bg-orange-500 shadow-[0_0_10px_3px_rgba(249,115,22,0.8)]';
      return 'bg-yellow-500 shadow-[0_0_10px_3px_rgba(234,179,8,0.8)]'; // Medical, Accident, General
    };

    incidents.forEach(inc => {
      if (inc.lat && inc.lng) {
        const isSelected = selectedIncident && selectedIncident.id === inc.id;
        const el = document.createElement('div');
        
        if (isSelected) {
          const baseColor = getCategoryColor(inc.category).split(' ')[0];
          el.className = 'flex flex-col items-center cursor-pointer relative z-40';
          el.innerHTML = `
            <div class="bg-slate-900/90 text-white px-2 py-1 rounded border border-white/50 mb-1 whitespace-nowrap text-[11px] font-bold shadow-[0_0_15px_rgba(255,255,255,0.5)]">
              🚨 ${inc.location || 'Reported Location'}
            </div>
            <div class="w-8 h-8 ${baseColor} rounded-full animate-ping absolute mt-6 opacity-75"></div>
            <div class="w-4 h-4 ${baseColor} rounded-full relative z-10 border-2 border-white mt-1 shadow-[0_0_15px_rgba(255,255,255,0.8)]"></div>
          `;
        } else {
          el.className = `w-3.5 h-3.5 rounded-full border border-white ${getCategoryColor(inc.category)} opacity-80 hover:scale-150 transition-transform`;
        }

        const marker = new maplibregl.Marker({ element: el }).setLngLat([inc.lng, inc.lat]).addTo(map.current);
        markersRef.current.push(marker);
      }
    });

    // Track resources to exclude from normal rendering
    const assignedResIds = new Set();
    
    // Animation tracking
    let activeAnimationFrames = [];
    let activeRouteIds = [];

    const drawRoutes = async () => {
      if (!selectedIncident || !selectedIncident.assigned_resource_ids) return;
      
      try {
        const ids = JSON.parse(selectedIncident.assigned_resource_ids);
        if (!ids || ids.length === 0) return;

        ids.forEach(id => assignedResIds.add(id));

        for (const resId of ids) {
          const res = resources.find(r => r.id === resId);
          if (!res) continue;

          let routeGeoJSON = {
            type: "LineString",
            coordinates: [[res.lng, res.lat], [selectedIncident.lng, selectedIncident.lat]]
          };

          try {
            const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${res.lng},${res.lat};${selectedIncident.lng},${selectedIncident.lat}?geometries=geojson`;
            const routeResponse = await fetch(osrmUrl);
            const routeData = await routeResponse.json();
            if (routeData.routes && routeData.routes.length > 0) {
              routeGeoJSON = routeData.routes[0].geometry;
            }
          } catch (e) {
            console.warn("OSRM Route fetch failed, using straight-line fallback.", e);
          }

          const routeId = `route-${res.id}`;
          activeRouteIds.push(routeId);

          let lineColor = '#06b6d4'; // default cyan
          let markerColor = 'bg-neon-cyan';
          if (res.type === 'Police Unit') {
            lineColor = '#3b82f6'; // neon blue
            markerColor = 'bg-blue-500';
          } else if (res.type === 'NDRF Team' || res.type === 'Rescue Boat') {
            lineColor = '#06b6d4'; // neon cyan
            markerColor = 'bg-cyan-400';
          } else if (res.type === 'Fire Truck') {
            lineColor = '#ef4444'; // red
            markerColor = 'bg-red-500';
          }

          if (map.current.getSource(routeId)) {
            map.current.getSource(routeId).setData(routeGeoJSON);
          } else {
            map.current.addSource(routeId, { type: 'geojson', data: routeGeoJSON });
            map.current.addLayer({
              id: `route-layer-${res.id}`,
              type: 'line',
              source: routeId,
              layout: { 'line-join': 'round', 'line-cap': 'round' },
              paint: { 'line-color': lineColor, 'line-width': 4, 'line-opacity': 0.7, 'line-dasharray': [2, 1] }
            });
          }

          // Animated Vehicle
          const el = document.createElement('div');
          el.className = `w-5 h-5 bg-white rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,1)] z-50 border-2 ${res.type === 'Police Unit' ? 'border-blue-500' : 'border-neon-cyan'}`;
          el.innerHTML = `<div class="w-2.5 h-2.5 ${markerColor} rounded-full animate-ping"></div>`;
          const vehicleMarker = new maplibregl.Marker({ element: el }).setLngLat(routeGeoJSON.coordinates[0]).addTo(map.current);
          markersRef.current.push(vehicleMarker);

          const coords = routeGeoJSON.coordinates;
          const duration = 12000; // 12 seconds
          const startTime = performance.now();

          const animate = (timestamp) => {
            const elapsed = timestamp - startTime;
            let t = Math.min(elapsed / duration, 1);
            
            if (coords.length === 2) {
              const lng = coords[0][0] + (coords[1][0] - coords[0][0]) * t;
              const lat = coords[0][1] + (coords[1][1] - coords[0][1]) * t;
              vehicleMarker.setLngLat([lng, lat]);
            } else {
              const totalSegments = coords.length - 1;
              const currentSegmentFloat = t * totalSegments;
              const currentIndex = Math.min(Math.floor(currentSegmentFloat), totalSegments - 1);
              const segmentT = currentSegmentFloat - currentIndex;
              const start = coords[currentIndex];
              const end = coords[currentIndex + 1];
              if (start && end) {
                const lng = start[0] + (end[0] - start[0]) * segmentT;
                const lat = start[1] + (end[1] - start[1]) * segmentT;
                vehicleMarker.setLngLat([lng, lat]);
              }
            }
            if (t < 1) {
              activeAnimationFrames.push(requestAnimationFrame(animate));
            }
          };
          activeAnimationFrames.push(requestAnimationFrame(animate));
        }
        
        // --- ADD INTELLIGENCE FLOW ROUTE (INCIDENT -> HQ) ---
        const BENGALURU_HQ = [77.5946, 12.9716]; // lng, lat
        let intelRouteGeoJSON = {
          type: "LineString",
          coordinates: [[selectedIncident.lng, selectedIncident.lat], BENGALURU_HQ]
        };

        try {
          const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${selectedIncident.lng},${selectedIncident.lat};${BENGALURU_HQ[0]},${BENGALURU_HQ[1]}?geometries=geojson`;
          const routeResponse = await fetch(osrmUrl);
          const routeData = await routeResponse.json();
          if (routeData.routes && routeData.routes.length > 0) {
            intelRouteGeoJSON = routeData.routes[0].geometry;
          }
        } catch (e) {
          console.warn("OSRM Route fetch failed for Intel Flow, using straight-line fallback.", e);
        }

        const intelRouteId = `route-intel-${selectedIncident.id}`;
        activeRouteIds.push(intelRouteId);

        if (map.current.getSource(intelRouteId)) {
          map.current.getSource(intelRouteId).setData(intelRouteGeoJSON);
        } else {
          map.current.addSource(intelRouteId, { type: 'geojson', data: intelRouteGeoJSON });
          
          // Glow layer
          map.current.addLayer({
            id: `route-layer-intel-glow-${selectedIncident.id}`,
            type: 'line',
            source: intelRouteId,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#d946ef', 'line-width': 12, 'line-opacity': 0.4, 'line-blur': 4 } // fuchsia glow
          });
          
          // Core line
          map.current.addLayer({
            id: `route-layer-intel-${selectedIncident.id}`,
            type: 'line',
            source: intelRouteId,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#fdf4ff', 'line-width': 3, 'line-opacity': 1, 'line-dasharray': [2, 2] } // bright white core
          });
        }

        // Animated Data Pulse
        const pulseEl = document.createElement('div');
        pulseEl.className = 'w-6 h-6 bg-fuchsia-500 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(217,70,239,1)] z-50 border-2 border-white opacity-90';
        pulseEl.innerHTML = `<div class="w-3 h-3 bg-white rounded-full animate-ping"></div>`;
        const pulseMarker = new maplibregl.Marker({ element: pulseEl }).setLngLat(intelRouteGeoJSON.coordinates[0]).addTo(map.current);
        markersRef.current.push(pulseMarker);

        const intelCoords = intelRouteGeoJSON.coordinates;
        const intelDuration = 4000; // Much faster for data transmission
        const intelStartTime = performance.now();

        const animateIntel = (timestamp) => {
          const elapsed = timestamp - intelStartTime;
          let t = (elapsed % intelDuration) / intelDuration; // Loop infinitely
          
          if (intelCoords.length === 2) {
            const lng = intelCoords[0][0] + (intelCoords[1][0] - intelCoords[0][0]) * t;
            const lat = intelCoords[0][1] + (intelCoords[1][1] - intelCoords[0][1]) * t;
            pulseMarker.setLngLat([lng, lat]);
          } else {
            const totalSegments = intelCoords.length - 1;
            const currentSegmentFloat = t * totalSegments;
            const currentIndex = Math.min(Math.floor(currentSegmentFloat), totalSegments - 1);
            const segmentT = currentSegmentFloat - currentIndex;
            const start = intelCoords[currentIndex];
            const end = intelCoords[currentIndex + 1];
            if (start && end) {
              const lng = start[0] + (end[0] - start[0]) * segmentT;
              const lat = start[1] + (end[1] - start[1]) * segmentT;
              pulseMarker.setLngLat([lng, lat]);
            }
          }
          activeAnimationFrames.push(requestAnimationFrame(animateIntel));
        };
        activeAnimationFrames.push(requestAnimationFrame(animateIntel));
        // --- END INTELLIGENCE FLOW ---

      } catch (e) {
        console.error("Error drawing routes:", e);
      }
    };

    drawRoutes();

    // Render normal resources
    resources.forEach(res => {
      if (res.lat && res.lng && !assignedResIds.has(res.id)) {
        const el = document.createElement('div');
        el.className = 'w-3 h-3 bg-blue-500 border-2 border-white rounded-full shadow-[0_0_8px_rgba(59,130,246,0.8)] opacity-60';
        const marker = new maplibregl.Marker({ element: el }).setLngLat([res.lng, res.lat]).addTo(map.current);
        markersRef.current.push(marker);
      }
    });

    return () => {
      activeAnimationFrames.forEach(cancelAnimationFrame);
      if (map.current) {
        activeRouteIds.forEach(id => {
          const baseId = id.replace('route-', '');
          
          if (map.current.getLayer(`route-layer-${baseId}`)) {
            map.current.removeLayer(`route-layer-${baseId}`);
          }
          if (map.current.getLayer(`route-layer-intel-glow-${baseId.replace('intel-', '')}`)) {
            map.current.removeLayer(`route-layer-intel-glow-${baseId.replace('intel-', '')}`);
          }
          
          if (map.current.getSource(id)) {
            map.current.removeSource(id);
          }
        });
      }
    };
  }, [incidents, resources, mapLoaded, selectedIncident]);

  // Window resize handler to ensure map always fills container
  useEffect(() => {
    const handleResize = () => {
      if (map.current && mapLoaded) {
        map.current.resize();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mapLoaded]);

  return (
    <div className="glass-panel relative overflow-hidden h-full min-h-[400px] shadow-[0_0_25px_rgba(6,182,212,0.2)] flex flex-col border-neon-cyan/50 rounded-2xl transition-all duration-500 hover:shadow-[0_0_35px_rgba(6,182,212,0.3)]">
      
      {/* Glow Overlay */}
      <div className="absolute inset-0 pointer-events-none z-10" style={{
        background: 'radial-gradient(circle at 50% 50%, rgba(6, 182, 212, 0.05) 0%, rgba(11,15,26,0.6) 100%)',
        boxShadow: 'inset 0 0 50px rgba(11,15,26,0.9)'
      }}></div>

      {/* Loading State */}
      {!mapLoaded && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-dark-bg/90 backdrop-blur-sm">
          <Loader2 className="animate-spin text-neon-cyan mb-4" size={48} />
          <h2 className="text-xl font-bold text-white tracking-widest uppercase">Initializing Geospatial Engine...</h2>
        </div>
      )}

      {/* Map Container */}
      <div ref={mapContainer} className="w-full h-full absolute inset-0" />
    </div>
  );
}
