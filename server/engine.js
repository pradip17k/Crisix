// Calculate distance in km between two lat/lng points
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Disaster to Resource Type Mapping Matrix
const DISASTER_MAPPING = {
  "Flood": ["Rescue Boat", "Police Unit"],
  "Landslide": ["NDRF Team", "Police Unit"],
  "Cyclone": ["Evacuation Team", "Relief Camp", "Medical Unit"],
  "Earthquake": ["NDRF Team", "Medical Unit", "Police Unit"],
  "Fire": ["Fire Truck", "Police Unit"],
  "Road Accident": ["Ambulance", "Police Unit"],
  "Building Collapse": ["NDRF Team", "Ambulance", "Police Unit"],
  "Medical Emergency": ["Ambulance"],
  "Storm": ["Evacuation Team", "Police Unit"],
  "Industrial Hazard": ["Police Unit", "Evacuation Team"]
};

async function allocateResources(db, incidentId, extractedData, hasImage = false) {
  let severityScore = 0;
  if (extractedData.severity === 'Critical') severityScore = 50;
  if (extractedData.severity === 'Moderate') severityScore = 20;
  if (extractedData.severity === 'Low') severityScore = 5;

  const peopleScore = Math.min(extractedData.people_count * 2, 40); // Cap at 40
  const visualBoost = hasImage ? 20 : 0;
  
  // High crowd scenario priority boost
  const crowdControlBoost = extractedData.people_count > 20 ? 15 : 0;
  
  // Calculate total priority
  const priorityScore = severityScore + peopleScore + visualBoost + crowdControlBoost;
  
  const priorityBreakdown = JSON.stringify({
    severity_weight: severityScore,
    people_weight: peopleScore,
    visual_evidence_boost: visualBoost,
    crowd_control_boost: crowdControlBoost,
    total: priorityScore
  });

  // Determine required resource types
  const requiredTypes = DISASTER_MAPPING[extractedData.category] || ["Ambulance", "Police Unit"];
  const assignedResourceIds = [];
  let minAssignedDistance = Infinity;

  const BENGALURU_HQ = { lat: 12.9716, lng: 77.5946 };

  // Find nearest available resource for EACH required type
  for (const type of requiredTypes) {
    const resources = await db.all("SELECT * FROM Resources WHERE status = 'Available' AND type = ?", [type]);
    if (resources.length === 0) continue;
    
    let bestResource = null;
    let minDistance = Infinity;
    
    const isCentralized = type === 'Police Unit' || type === 'NDRF Team';

    for (const res of resources) {
      const originLat = isCentralized ? BENGALURU_HQ.lat : res.lat;
      const originLng = isCentralized ? BENGALURU_HQ.lng : res.lng;
      const dist = calculateDistance(extractedData.lat, extractedData.lng, originLat, originLng);
      if (dist < minDistance) {
        minDistance = dist;
        bestResource = res;
      }
    }

    if (bestResource) {
      assignedResourceIds.push(bestResource.id);
      if (minDistance < minAssignedDistance) minAssignedDistance = minDistance;
      
      if (isCentralized) {
        await db.run("UPDATE Resources SET status = 'Busy', assigned_incident_id = ?, lat = ?, lng = ? WHERE id = ?", 
          [incidentId, BENGALURU_HQ.lat, BENGALURU_HQ.lng, bestResource.id]);
      } else {
        await db.run("UPDATE Resources SET status = 'Busy', assigned_incident_id = ? WHERE id = ?", 
          [incidentId, bestResource.id]);
      }
    }
  }

  // Update breakdown with distance and ETA
  const finalBreakdown = {
    severity_weight: severityScore,
    people_weight: peopleScore,
    visual_evidence_boost: visualBoost,
    crowd_control_boost: crowdControlBoost,
    total: priorityScore
  };

  if (minAssignedDistance !== Infinity) {
    finalBreakdown.nearest_distance_km = parseFloat(minAssignedDistance.toFixed(1));
    finalBreakdown.nearest_eta_min = Math.round((minAssignedDistance / 40) * 60); // 40 km/h avg speed
  }
  
  // Calculate fixed HQ Intelligence Flow distance
  const hqDistance = calculateDistance(extractedData.lat, extractedData.lng, BENGALURU_HQ.lat, BENGALURU_HQ.lng);
  finalBreakdown.hq_distance_km = parseFloat(hqDistance.toFixed(1));
  finalBreakdown.hq_eta_min = Math.round((hqDistance / 60) * 60); // 60 km/h digital/comm routing sim or general response

  // Update DB with scores and JSON array of assigned IDs
  await db.run(
    "UPDATE Incidents SET priority_score = ?, priority_breakdown = ?, assigned_resource_ids = ?, status = ? WHERE id = ?",
    [priorityScore, JSON.stringify(finalBreakdown), JSON.stringify(assignedResourceIds), assignedResourceIds.length > 0 ? 'Assigned' : 'Pending', incidentId]
  );

  return assignedResourceIds;
}

module.exports = { allocateResources };
