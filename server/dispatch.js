/**
 * dispatch.js — Automated Multi-Channel Emergency Dispatch Engine
 * 
 * Sends automated SMS (via Twilio) and Email (via Nodemailer) alerts to
 * police stations, ambulance services, hospitals, fire departments, and
 * municipal authorities immediately after resource allocation.
 */

const twilio = require('twilio');
const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

// ─── Twilio Setup ───────────────────────────────────────────────────────────────
const twilioClient = (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN)
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

const TWILIO_FROM = process.env.TWILIO_PHONE_NUMBER || '';

// ─── Email Setup (Nodemailer) ───────────────────────────────────────────────────
const emailTransporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '', // App password for Gmail
  },
});

const EMAIL_FROM = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'crisix-dispatch@system.com';

// ─── Severity → Emoji + Label ────────────────────────────────────────────────────
const SEVERITY_MAP = {
  'Critical': { emoji: '🔴', label: 'CRITICAL', color: '#ef4444' },
  'Moderate': { emoji: '🟡', label: 'MODERATE', color: '#eab308' },
  'Low':      { emoji: '🟢', label: 'LOW',      color: '#22c55e' },
};

/**
 * Format an SMS message body for emergency dispatch.
 */
function formatSmsBody(incident, assignedResources) {
  const sev = SEVERITY_MAP[incident.severity] || SEVERITY_MAP['Moderate'];
  const resourceList = assignedResources.map(r => `• ${r.type} (ID: ${r.id})`).join('\n');

  return [
    `${sev.emoji} CRISIX EMERGENCY ALERT ${sev.emoji}`,
    `━━━━━━━━━━━━━━━━━━━━━━━━`,
    `Severity: ${sev.label}`,
    `Category: ${incident.category}`,
    `Location: ${incident.location}`,
    `Coords: ${incident.lat}, ${incident.lng}`,
    `People Affected: ${incident.people_count}`,
    `Priority Score: ${incident.priority_score}`,
    ``,
    `📋 Situation:`,
    `${incident.raw_text?.substring(0, 200)}`,
    ``,
    `🚒 Resources Deployed:`,
    resourceList || '(None assigned yet)',
    ``,
    `📍 Google Maps: https://maps.google.com/?q=${incident.lat},${incident.lng}`,
    ``,
    `Incident #${incident.id} | ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
    `— Crisix Command Center`,
  ].join('\n');
}

/**
 * Format an HTML email body for emergency dispatch.
 */
function formatEmailHtml(incident, assignedResources) {
  const sev = SEVERITY_MAP[incident.severity] || SEVERITY_MAP['Moderate'];
  const resourceRows = assignedResources.map(r =>
    `<tr><td style="padding:6px 12px;border-bottom:1px solid #334155;">${r.type}</td><td style="padding:6px 12px;border-bottom:1px solid #334155;">ID-${r.id}</td><td style="padding:6px 12px;border-bottom:1px solid #334155;">${r.status}</td></tr>`
  ).join('');

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="background:#0f172a;color:#e2e8f0;font-family:'Segoe UI',Arial,sans-serif;padding:0;margin:0;">
  <div style="max-width:600px;margin:0 auto;padding:24px;">
    
    <!-- Header Banner -->
    <div style="background:linear-gradient(135deg,${sev.color}22,#1e293b);border:1px solid ${sev.color}88;border-radius:12px;padding:20px;margin-bottom:20px;text-align:center;">
      <h1 style="margin:0;color:${sev.color};font-size:24px;letter-spacing:2px;">
        ${sev.emoji} CRISIX EMERGENCY DISPATCH
      </h1>
      <div style="color:#94a3b8;font-size:12px;margin-top:8px;text-transform:uppercase;letter-spacing:3px;">
        Automated Alert System • Incident #${incident.id}
      </div>
    </div>

    <!-- Severity Badge -->
    <div style="text-align:center;margin-bottom:20px;">
      <span style="background:${sev.color};color:white;padding:6px 20px;border-radius:20px;font-weight:bold;font-size:14px;letter-spacing:1px;">
        ${sev.label} PRIORITY
      </span>
    </div>

    <!-- Incident Details -->
    <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:20px;margin-bottom:16px;">
      <h2 style="margin:0 0 12px 0;color:#00f3ff;font-size:16px;">📋 Incident Details</h2>
      <table style="width:100%;border-collapse:collapse;color:#cbd5e1;font-size:14px;">
        <tr><td style="padding:6px 0;color:#64748b;width:140px;">Category</td><td style="font-weight:bold;">${incident.category}</td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">Location</td><td style="font-weight:bold;">${incident.location}</td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">Coordinates</td><td>${incident.lat}, ${incident.lng}</td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">People Affected</td><td style="font-weight:bold;color:${sev.color};">${incident.people_count}</td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">Priority Score</td><td style="font-weight:bold;">${incident.priority_score}/110</td></tr>
      </table>
    </div>

    <!-- Situation Report -->
    <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:20px;margin-bottom:16px;">
      <h2 style="margin:0 0 12px 0;color:#00f3ff;font-size:16px;">📡 Situation Report</h2>
      <p style="color:#94a3b8;line-height:1.6;margin:0;font-style:italic;">
        "${incident.raw_text}"
      </p>
    </div>

    <!-- AI Analysis -->
    <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:20px;margin-bottom:16px;">
      <h2 style="margin:0 0 12px 0;color:#00f3ff;font-size:16px;">🧠 AI Analysis</h2>
      <p style="color:#94a3b8;line-height:1.6;margin:0;">
        ${incident.ai_explanation || 'No AI analysis available.'}
      </p>
    </div>

    <!-- Deployed Resources -->
    <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:20px;margin-bottom:16px;">
      <h2 style="margin:0 0 12px 0;color:#00f3ff;font-size:16px;">🚒 Deployed Resources</h2>
      ${assignedResources.length > 0 ? `
      <table style="width:100%;border-collapse:collapse;color:#cbd5e1;font-size:13px;">
        <thead>
          <tr style="color:#64748b;text-transform:uppercase;font-size:11px;letter-spacing:1px;">
            <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #475569;">Type</th>
            <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #475569;">ID</th>
            <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #475569;">Status</th>
          </tr>
        </thead>
        <tbody>${resourceRows}</tbody>
      </table>` : '<p style="color:#64748b;">No resources assigned yet.</p>'}
    </div>

    <!-- Map Link -->
    <div style="text-align:center;margin-bottom:20px;">
      <a href="https://maps.google.com/?q=${incident.lat},${incident.lng}" 
         style="display:inline-block;background:#0891b2;color:white;padding:12px 30px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;">
        📍 Open Location in Google Maps
      </a>
    </div>

    <!-- Footer -->
    <div style="text-align:center;color:#475569;font-size:11px;border-top:1px solid #334155;padding-top:16px;">
      <p style="margin:0;">This is an automated dispatch from <strong>Crisix Command Center</strong></p>
      <p style="margin:4px 0 0 0;">Dispatched at ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</p>
    </div>

  </div>
</body>
</html>`;
}

/**
 * Send an SMS via Twilio.
 * Returns { success, messageId, error }
 */
async function sendSms(toPhone, body) {
  if (!twilioClient) {
    console.log(`[DISPATCH-SIM] SMS → ${toPhone}:\n${body.substring(0, 120)}...`);
    return { success: true, messageId: `SIM-${Date.now()}`, simulated: true };
  }

  try {
    const message = await twilioClient.messages.create({
      body,
      from: TWILIO_FROM,
      to: toPhone,
    });
    console.log(`[DISPATCH] SMS sent to ${toPhone} → SID: ${message.sid}`);
    return { success: true, messageId: message.sid };
  } catch (error) {
    console.error(`[DISPATCH] SMS FAILED to ${toPhone}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Send an Email via Nodemailer.
 * Returns { success, messageId, error }
 */
async function sendEmail(toEmail, subject, htmlBody) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log(`[DISPATCH-SIM] Email → ${toEmail}: ${subject}`);
    return { success: true, messageId: `SIM-EMAIL-${Date.now()}`, simulated: true };
  }

  try {
    const info = await emailTransporter.sendMail({
      from: `"Crisix Command Center" <${EMAIL_FROM}>`,
      to: toEmail,
      subject,
      html: htmlBody,
    });
    console.log(`[DISPATCH] Email sent to ${toEmail} → ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[DISPATCH] Email FAILED to ${toEmail}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Main dispatch function — called after resource allocation.
 * 
 * 1. Fetches the contact registry from DB
 * 2. Matches contacts to incident category + severity
 * 3. Sends SMS / Email to each matched contact
 * 4. Logs every dispatch attempt to DispatchLog
 * 5. Returns array of dispatch results
 */
async function dispatchAlerts(db, incident, assignedResources, io) {
  const results = [];

  try {
    // Fetch contacts that match this incident's category (or wildcard '*')
    const contacts = await db.all(
      `SELECT * FROM DispatchContacts WHERE active = 1 AND (
        disaster_types LIKE '%' || ? || '%' OR disaster_types = '*'
      )`,
      [incident.category]
    );

    if (contacts.length === 0) {
      console.log(`[DISPATCH] No contacts configured for category: ${incident.category}`);
      return results;
    }

    // Filter by severity threshold
    const severityRank = { 'Low': 1, 'Moderate': 2, 'Critical': 3 };
    const incidentRank = severityRank[incident.severity] || 2;

    const smsBody = formatSmsBody(incident, assignedResources);
    const emailSubject = `🚨 [${incident.severity?.toUpperCase()}] ${incident.category} Alert — ${incident.location} | Crisix #${incident.id}`;
    const emailHtml = formatEmailHtml(incident, assignedResources);

    // Emit initial dispatch-started event so frontend can show the animation
    if (io) {
      io.emit('dispatch_started', { 
        incident_id: incident.id, 
        total_contacts: contacts.length,
        category: incident.category,
        severity: incident.severity
      });
    }

    for (const contact of contacts) {
      const minRank = severityRank[contact.min_severity] || 1;
      if (incidentRank < minRank) {
        console.log(`[DISPATCH] Skipping ${contact.name} — severity ${incident.severity} below threshold ${contact.min_severity}`);
        continue;
      }

      // Determine channels for this contact
      const channels = (contact.channels || 'sms').split(',').map(c => c.trim().toLowerCase());

      for (const channel of channels) {
        let dispatchResult = null;

        // In simulation mode, add a realistic delay between each dispatch (400-800ms)
        const isSimulation = (channel === 'sms' && !twilioClient) || (channel === 'email' && (!process.env.EMAIL_USER || !process.env.EMAIL_PASS));
        if (isSimulation) {
          await new Promise(r => setTimeout(r, 400 + Math.random() * 400));
        }

        if (channel === 'sms' && contact.phone) {
          dispatchResult = await sendSms(contact.phone, smsBody);
          dispatchResult.channel = 'sms';
          dispatchResult.recipient = contact.phone;
        } else if (channel === 'email' && contact.email) {
          dispatchResult = await sendEmail(contact.email, emailSubject, emailHtml);
          dispatchResult.channel = 'email';
          dispatchResult.recipient = contact.email;
        }

        if (dispatchResult) {
          dispatchResult.contact_name = contact.name;
          dispatchResult.contact_agency = contact.agency;
          results.push(dispatchResult);

          // Log to database
          await db.run(
            `INSERT INTO DispatchLog (incident_id, contact_id, contact_name, agency, channel, recipient, status, message_id, error, simulated)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              incident.id,
              contact.id,
              contact.name,
              contact.agency,
              dispatchResult.channel,
              dispatchResult.recipient,
              dispatchResult.success ? 'sent' : 'failed',
              dispatchResult.messageId || null,
              dispatchResult.error || null,
              dispatchResult.simulated ? 1 : 0,
            ]
          );

          // Emit each dispatch live so frontend updates in real-time (one by one)
          if (io) {
            const latestLog = await db.get(
              `SELECT * FROM DispatchLog WHERE incident_id = ? ORDER BY id DESC LIMIT 1`,
              [incident.id]
            );
            io.emit('dispatch_live', { 
              incident_id: incident.id, 
              log: latestLog,
              progress: results.length,
            });
          }
        }
      }
    }

    // Emit final dispatch-complete event
    if (io) {
      const allLogs = await db.all(
        `SELECT * FROM DispatchLog WHERE incident_id = ? ORDER BY dispatched_at DESC`,
        [incident.id]
      );
      io.emit('dispatch_update', { incident_id: incident.id, logs: allLogs });
      io.emit('dispatch_complete', { 
        incident_id: incident.id, 
        total_sent: results.filter(r => r.success).length,
        total_failed: results.filter(r => !r.success).length,
      });
    }

    console.log(`[DISPATCH] Completed: ${results.length} dispatches for Incident #${incident.id}`);
  } catch (error) {
    console.error(`[DISPATCH] System error:`, error.message);
  }

  return results;
}

module.exports = { dispatchAlerts, sendSms, sendEmail };
