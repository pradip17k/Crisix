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

  return db;
}

function getDB() {
  return db;
}

module.exports = { initDB, getDB };
