const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const dotenv = require('dotenv');
const { initDB, getDB } = require('./database');
const { processIncidentText } = require('./ai');
const { allocateResources } = require('./engine');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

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
    await allocateResources(db, newIncidentId, extractedData, !!image_data);

    // 4. Fetch updated incident
    const newIncident = await db.get("SELECT * FROM Incidents WHERE id = ?", [newIncidentId]);
    
    // 5. Notify Frontend
    io.emit('incident_update', newIncident);
    io.emit('resources_update', await db.all("SELECT * FROM Resources"));
    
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

const PORT = process.env.PORT || 5000;

initDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
