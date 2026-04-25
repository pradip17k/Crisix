const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

let db;

async function initDB() {
  db = await open({
    filename: path.join(__dirname, 'database.sqlite'),
    driver: sqlite3.Database
  });

  // For this major upgrade, we will drop and recreate tables to ensure schema matches the new 1-to-many resource mapping.
  await db.exec(`
    DROP TABLE IF EXISTS Incidents;
    DROP TABLE IF EXISTS Resources;
    
    CREATE TABLE Incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      raw_text TEXT,
      category TEXT,
      severity TEXT,
      location TEXT,
      lat REAL,
      lng REAL,
      people_count INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'Pending',
      priority_score REAL DEFAULT 0,
      assigned_resource_ids TEXT, -- JSON array of resource IDs
      ai_explanation TEXT,
      priority_breakdown TEXT,
      image_data TEXT
    );

    CREATE TABLE Resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT,
      lat REAL,
      lng REAL,
      status TEXT DEFAULT 'Available',
      capacity INTEGER,
      assigned_incident_id INTEGER
    );

    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT,
      password TEXT,
      role TEXT
    );
    
    CREATE TABLE IF NOT EXISTS Logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      user_id INTEGER
    );

    CREATE TABLE IF NOT EXISTS DispatchContacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      agency TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      channels TEXT DEFAULT 'sms',
      disaster_types TEXT DEFAULT '*',
      min_severity TEXT DEFAULT 'Low',
      active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS DispatchLog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      incident_id INTEGER,
      contact_id INTEGER,
      contact_name TEXT,
      agency TEXT,
      channel TEXT,
      recipient TEXT,
      status TEXT DEFAULT 'pending',
      message_id TEXT,
      error TEXT,
      simulated INTEGER DEFAULT 0,
      dispatched_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log("Seeding massive resource fleet across Bengaluru...");
  
  const seedResources = [
    // Ambulances
    { type: 'Ambulance', lat: 12.9716, lng: 77.5946, cap: 2 },
    { type: 'Ambulance', lat: 12.9352, lng: 77.6245, cap: 2 },
    { type: 'Ambulance', lat: 13.0068, lng: 77.5815, cap: 2 },
    { type: 'Ambulance', lat: 12.9279, lng: 77.6271, cap: 2 },
    
    // Fire Trucks
    { type: 'Fire Truck', lat: 12.9850, lng: 77.5500, cap: 5 },
    { type: 'Fire Truck', lat: 12.9100, lng: 77.6000, cap: 5 },
    { type: 'Fire Truck', lat: 13.0200, lng: 77.6400, cap: 5 },
    
    // Rescue Boats (positioned near lakes)
    { type: 'Rescue Boat', lat: 12.9400, lng: 77.6400, cap: 10 }, // Near Agara Lake
    { type: 'Rescue Boat', lat: 12.8900, lng: 77.5900, cap: 10 }, // Near Madiwala
    
    // NDRF / Evacuation Teams
    { type: 'NDRF Team', lat: 13.0500, lng: 77.5000, cap: 50 },
    { type: 'Evacuation Team', lat: 12.9000, lng: 77.5500, cap: 40 },
    
    // Police
    { type: 'Police Unit', lat: 12.9700, lng: 77.6000, cap: 4 },
    { type: 'Police Unit', lat: 12.9500, lng: 77.5800, cap: 4 },
    { type: 'Police Unit', lat: 12.9300, lng: 77.6100, cap: 4 },
    
    // Specialized
    { type: 'Medical Unit', lat: 12.9800, lng: 77.5900, cap: 20 },
    { type: 'Structural Engineer', lat: 12.9600, lng: 77.6500, cap: 1 },
    { type: 'Excavator', lat: 13.0100, lng: 77.5500, cap: 0 },
    { type: 'Crane', lat: 12.9900, lng: 77.6600, cap: 0 },
    { type: 'Relief Camp', lat: 12.9000, lng: 77.5000, cap: 500 }
  ];

  const insertStmt = await db.prepare("INSERT INTO Resources (type, lat, lng, capacity) VALUES (?, ?, ?, ?)");
  for (const r of seedResources) {
    await insertStmt.run(r.type, r.lat, r.lng, r.cap);
  }
  await insertStmt.finalize();

  // Seed emergency dispatch contacts for Bengaluru
  console.log("Seeding emergency dispatch contacts...");
  
  const seedContacts = [
    // Police
    { name: 'Bengaluru City Police Control Room',   agency: 'Police',     phone: '+919480073100', email: 'control@blrpolice.gov.in',       channels: 'sms,email', types: '*',              min: 'Moderate' },
    { name: 'Koramangala Police Station',            agency: 'Police',     phone: '+919480073142', email: 'koramangala@blrpolice.gov.in',   channels: 'sms',       types: 'Fire,Road Accident,Building Collapse,Earthquake', min: 'Low' },
    { name: 'Indiranagar Police Station',            agency: 'Police',     phone: '+919480073155', email: 'indiranagar@blrpolice.gov.in',   channels: 'sms',       types: '*',              min: 'Moderate' },
    // Ambulance / Medical
    { name: '108 Ambulance Service',                 agency: 'Ambulance',  phone: '+919108108108', email: null,                             channels: 'sms',       types: 'Medical Emergency,Road Accident,Building Collapse,Fire,Earthquake', min: 'Low' },
    { name: 'Manipal Hospital Emergency',            agency: 'Hospital',   phone: '+918044445555', email: 'emergency@manipalhospital.org',  channels: 'sms,email', types: 'Medical Emergency,Road Accident,Building Collapse,Fire', min: 'Moderate' },
    { name: 'Victoria Hospital Emergency Ward',      agency: 'Hospital',   phone: '+918026701150', email: 'emergency@victoriahospital.in',  channels: 'email',     types: '*',              min: 'Critical' },
    // Fire
    { name: 'Bengaluru Fire & Emergency Services',   agency: 'Fire',       phone: '+918022971500', email: 'hq@blrfire.gov.in',             channels: 'sms,email', types: 'Fire,Industrial Hazard,Building Collapse', min: 'Low' },
    // NDRF / Disaster
    { name: 'NDRF 10th Battalion — Bengaluru',       agency: 'NDRF',       phone: '+918025441580', email: 'bn10@ndrf.gov.in',              channels: 'sms,email', types: 'Flood,Landslide,Cyclone,Earthquake,Building Collapse', min: 'Moderate' },
    // Municipal
    { name: 'BBMP Disaster Management Cell',         agency: 'Municipal',  phone: '+918022660000', email: 'disaster-mgmt@bbmp.gov.in',     channels: 'email',     types: '*',              min: 'Critical' },
    // Evacuation
    { name: 'Karnataka SEOC',                        agency: 'State Govt', phone: '+918022340676', email: 'seoc@karnataka.gov.in',          channels: 'email',     types: 'Cyclone,Earthquake,Flood,Landslide', min: 'Critical' },
  ];

  const contactStmt = await db.prepare(
    "INSERT INTO DispatchContacts (name, agency, phone, email, channels, disaster_types, min_severity) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  for (const c of seedContacts) {
    await contactStmt.run(c.name, c.agency, c.phone, c.email, c.channels, c.types, c.min);
  }
  await contactStmt.finalize();
  console.log(`Seeded ${seedContacts.length} dispatch contacts.`);

  return db;
}

function getDB() {
  return db;
}

module.exports = { initDB, getDB };
