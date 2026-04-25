const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const dotenv = require('dotenv');
const { initDB, getDB } = require('./database');
const { processIncidentText } = require('./ai');
const { allocateResources } = require('./engine');
const { dispatchAlerts } = require('./dispatch');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT"]
  }
});

app.post('/api/incidents', async (req, res) => {
  try {
    const { raw_text, image_data } = req.body;
    const db = getDB();

    // 1. Process via AI
    const extractedData = await processIncidentText(raw_text, image_data);
    
    // 2. Initial DB Insert
    const insertResult = await db.run(
      `INSERT INTO Incidents (raw_text, category, severity, location, lat, lng, people_count, ai_explanation, image_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [raw_text, extractedData.category, extractedData.severity, extractedData.location, extractedData.lat, extractedData.lng, extractedData.people_count, extractedData.ai_explanation, image_data || null]
    );
    const newIncidentId = insertResult.lastID;

    // 3. Priority Scoring & Allocation
    const assignedResourceIds = await allocateResources(db, newIncidentId, extractedData, !!image_data);

    // 4. Fetch updated incident
    const newIncident = await db.get("SELECT * FROM Incidents WHERE id = ?", [newIncidentId]);
    
    // 5. Notify Frontend
    io.emit('incident_update', newIncident);
    io.emit('resources_update', await db.all("SELECT * FROM Resources"));
    
    // 6. AUTO-DISPATCH: Send SMS + Email alerts to emergency contacts
    let assignedResources = [];
    if (assignedResourceIds && assignedResourceIds.length > 0) {
      const placeholders = assignedResourceIds.map(() => '?').join(',');
      assignedResources = await db.all(
        `SELECT * FROM Resources WHERE id IN (${placeholders})`,
        assignedResourceIds
      );
    }
    
    // Fire dispatch asynchronously (don't block the response)
    dispatchAlerts(db, newIncident, assignedResources, io).catch(err => {
      console.error("[DISPATCH] Background dispatch error:", err.message);
    });

    res.status(201).json(newIncident);
  } catch (error) {
    console.error("Error processing incident:", error);
    res.status(500).json({ error: "Failed to process incident" });
  }
});

app.get('/api/incidents', async (req, res) => {
  try {
    const db = getDB();
    const incidents = await db.all("SELECT * FROM Incidents ORDER BY priority_score DESC, timestamp DESC");
    res.json(incidents);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch incidents" });
  }
});

app.get('/api/resources', async (req, res) => {
  try {
    const db = getDB();
    const resources = await db.all("SELECT * FROM Resources");
    res.json(resources);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch resources" });
  }
});

// ─── Dispatch API Routes ────────────────────────────────────────────────────────

// Get all dispatch contacts
app.get('/api/dispatch/contacts', async (req, res) => {
  try {
    const db = getDB();
    const contacts = await db.all("SELECT * FROM DispatchContacts ORDER BY agency, name");
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch dispatch contacts" });
  }
});

// Add a new dispatch contact
app.post('/api/dispatch/contacts', async (req, res) => {
  try {
    const db = getDB();
    const { name, agency, phone, email, channels, disaster_types, min_severity } = req.body;
    const result = await db.run(
      `INSERT INTO DispatchContacts (name, agency, phone, email, channels, disaster_types, min_severity)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, agency, phone || null, email || null, channels || 'sms', disaster_types || '*', min_severity || 'Low']
    );
    const newContact = await db.get("SELECT * FROM DispatchContacts WHERE id = ?", [result.lastID]);
    res.status(201).json(newContact);
  } catch (error) {
    res.status(500).json({ error: "Failed to add contact" });
  }
});

// Update a dispatch contact
app.put('/api/dispatch/contacts/:id', async (req, res) => {
  try {
    const db = getDB();
    const { name, agency, phone, email, channels, disaster_types, min_severity, active } = req.body;
    await db.run(
      `UPDATE DispatchContacts SET name=?, agency=?, phone=?, email=?, channels=?, disaster_types=?, min_severity=?, active=? WHERE id=?`,
      [name, agency, phone, email, channels, disaster_types, min_severity, active, req.params.id]
    );
    const updated = await db.get("SELECT * FROM DispatchContacts WHERE id = ?", [req.params.id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to update contact" });
  }
});

// Delete a dispatch contact
app.delete('/api/dispatch/contacts/:id', async (req, res) => {
  try {
    const db = getDB();
    await db.run("DELETE FROM DispatchContacts WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete contact" });
  }
});

// Get dispatch logs (optionally filtered by incident_id)
app.get('/api/dispatch/logs', async (req, res) => {
  try {
    const db = getDB();
    const { incident_id } = req.query;
    let logs;
    if (incident_id) {
      logs = await db.all("SELECT * FROM DispatchLog WHERE incident_id = ? ORDER BY dispatched_at DESC", [incident_id]);
    } else {
      logs = await db.all("SELECT * FROM DispatchLog ORDER BY dispatched_at DESC LIMIT 100");
    }
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch dispatch logs" });
  }
});

// Manual re-dispatch for a specific incident
app.post('/api/dispatch/resend/:incidentId', async (req, res) => {
  try {
    const db = getDB();
    const incident = await db.get("SELECT * FROM Incidents WHERE id = ?", [req.params.incidentId]);
    if (!incident) return res.status(404).json({ error: "Incident not found" });

    let assignedResources = [];
    try {
      const ids = JSON.parse(incident.assigned_resource_ids || '[]');
      if (ids.length > 0) {
        const placeholders = ids.map(() => '?').join(',');
        assignedResources = await db.all(`SELECT * FROM Resources WHERE id IN (${placeholders})`, ids);
      }
    } catch(e) {}

    const results = await dispatchAlerts(db, incident, assignedResources, io);
    res.json({ dispatched: results.length, results });
  } catch (error) {
    res.status(500).json({ error: "Failed to re-dispatch" });
  }
});

const PORT = process.env.PORT || 5000;

initDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
