const { GoogleGenerativeAI, SchemaType } = require("@google/generative-ai");
const dotenv = require('dotenv');
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 5000; // 5 seconds initial backoff

/**
 * Bengaluru landmark coordinates lookup — precise lat/lng for known locations.
 * Used to correct AI-guessed coordinates after processing.
 */
const BENGALURU_LANDMARKS = {
  // Major Roads & Junctions
  'mg road':              { lat: 12.9758, lng: 77.6045 },
  'mahatma gandhi road':  { lat: 12.9758, lng: 77.6045 },
  'brigade road':         { lat: 12.9716, lng: 77.6065 },
  'commercial street':    { lat: 12.9820, lng: 77.6080 },
  'residency road':       { lat: 12.9735, lng: 77.5985 },
  'church street':        { lat: 12.9755, lng: 77.6035 },
  'lavelle road':         { lat: 12.9690, lng: 77.5975 },
  'cunningham road':      { lat: 12.9880, lng: 77.5885 },
  'race course road':     { lat: 12.9850, lng: 77.5820 },
  'seshadri road':        { lat: 12.9870, lng: 77.5750 },
  'kasturba road':        { lat: 12.9780, lng: 77.5920 },
  'richmond road':        { lat: 12.9650, lng: 77.5990 },
  'hosur road':           { lat: 12.9350, lng: 77.6150 },
  'outer ring road':      { lat: 12.9300, lng: 77.6800 },
  'old madras road':      { lat: 12.9950, lng: 77.6300 },
  'old airport road':     { lat: 12.9600, lng: 77.6480 },
  'bellary road':         { lat: 13.0100, lng: 77.5700 },
  'tumkur road':          { lat: 13.0200, lng: 77.5100 },
  'mysore road':          { lat: 12.9400, lng: 77.5350 },
  'bannerghatta road':    { lat: 12.8900, lng: 77.5970 },
  'sarjapur road':        { lat: 12.9100, lng: 77.6850 },
  'whitefield road':      { lat: 12.9700, lng: 77.7500 },

  // Neighborhoods & Areas
  'koramangala':          { lat: 12.9352, lng: 77.6245 },
  'indiranagar':          { lat: 12.9784, lng: 77.6408 },
  'jayanagar':            { lat: 12.9308, lng: 77.5838 },
  'basavanagudi':         { lat: 12.9420, lng: 77.5740 },
  'malleshwaram':         { lat: 12.9970, lng: 77.5710 },
  'rajajinagar':          { lat: 12.9900, lng: 77.5530 },
  'hsr layout':           { lat: 12.9116, lng: 77.6389 },
  'btm layout':           { lat: 12.9166, lng: 77.6101 },
  'jp nagar':             { lat: 12.9063, lng: 77.5857 },
  'whitefield':           { lat: 12.9698, lng: 77.7500 },
  'electronic city':      { lat: 12.8440, lng: 77.6739 },
  'marathahalli':         { lat: 12.9591, lng: 77.6974 },
  'hebbal':               { lat: 13.0358, lng: 77.5970 },
  'yelahanka':            { lat: 13.1007, lng: 77.5963 },
  'yeshwanthpur':         { lat: 13.0227, lng: 77.5510 },
  'majestic':             { lat: 12.9767, lng: 77.5713 },
  'shivajinagar':         { lat: 12.9857, lng: 77.6050 },
  'ulsoor':               { lat: 12.9812, lng: 77.6200 },
  'domlur':               { lat: 12.9610, lng: 77.6387 },
  'bellandur':            { lat: 12.9260, lng: 77.6762 },
  'sarjapur':             { lat: 12.8580, lng: 77.7870 },
  'banashankari':         { lat: 12.9255, lng: 77.5468 },
  'vijayanagar':          { lat: 12.9710, lng: 77.5330 },
  'peenya':               { lat: 13.0300, lng: 77.5190 },
  'rt nagar':             { lat: 13.0210, lng: 77.5970 },
  'frazer town':          { lat: 12.9940, lng: 77.6130 },
  'cox town':             { lat: 12.9930, lng: 77.6180 },
  'sadashivanagar':       { lat: 13.0060, lng: 77.5780 },
  'sankey road':          { lat: 13.0000, lng: 77.5750 },
  'wilson garden':        { lat: 12.9510, lng: 77.5950 },
  'adugodi':              { lat: 12.9490, lng: 77.6100 },
  'madiwala':             { lat: 12.9220, lng: 77.6170 },
  'silk board':           { lat: 12.9177, lng: 77.6230 },
  'kr puram':             { lat: 13.0070, lng: 77.6960 },
  'tin factory':          { lat: 13.0110, lng: 77.6680 },
  'kammanahalli':         { lat: 13.0120, lng: 77.6400 },
  'kalyan nagar':         { lat: 13.0280, lng: 77.6390 },
  'hennur':               { lat: 13.0440, lng: 77.6380 },
  'nagarbhavi':           { lat: 12.9600, lng: 77.5100 },
  'kengeri':              { lat: 12.9100, lng: 77.4850 },
  'bannerghatta':         { lat: 12.8000, lng: 77.5770 },

  // Landmarks & Points of Interest
  'cubbon park':          { lat: 12.9763, lng: 77.5929 },
  'lalbagh':              { lat: 12.9507, lng: 77.5848 },
  'lal bagh':             { lat: 12.9507, lng: 77.5848 },
  'vidhana soudha':       { lat: 12.9796, lng: 77.5907 },
  'bangalore palace':     { lat: 12.9985, lng: 77.5920 },
  'ub city':              { lat: 12.9714, lng: 77.5965 },
  'forum mall':           { lat: 12.9344, lng: 77.6112 },
  'orion mall':           { lat: 12.9920, lng: 77.5570 },
  'mantri mall':          { lat: 12.9910, lng: 77.5700 },
  'garuda mall':          { lat: 12.9700, lng: 77.6100 },
  'phoenix mall':         { lat: 12.9344, lng: 77.6112 },
  'iskon temple':         { lat: 12.9716, lng: 77.5510 },
  'iskcon temple':        { lat: 12.9716, lng: 77.5510 },
  'kempegowda bus station': { lat: 12.9767, lng: 77.5713 },
  'city railway station':  { lat: 12.9753, lng: 77.5695 },
  'cantonment station':    { lat: 12.9845, lng: 77.5960 },
  'kr market':             { lat: 12.9630, lng: 77.5780 },
  'city market':           { lat: 12.9630, lng: 77.5780 },
  'freedom park':          { lat: 12.9780, lng: 77.5830 },
  'chinnaswamy stadium':   { lat: 12.9788, lng: 77.5996 },
  'kanteerava stadium':    { lat: 12.9725, lng: 77.5950 },
  'namma metro':           { lat: 12.9767, lng: 77.5713 },
  'kempegowda airport':    { lat: 13.1989, lng: 77.7068 },
  'airport':               { lat: 13.1989, lng: 77.7068 },
  'hal airport':           { lat: 12.9500, lng: 77.6680 },

  // Lakes
  'ulsoor lake':           { lat: 12.9830, lng: 77.6200 },
  'hebbal lake':           { lat: 13.0450, lng: 77.5920 },
  'bellandur lake':        { lat: 12.9340, lng: 77.6700 },
  'madiwala lake':         { lat: 12.9220, lng: 77.6200 },
  'sankey tank':           { lat: 13.0020, lng: 77.5720 },
  'agara lake':            { lat: 12.9230, lng: 77.6380 },

  // Tech Parks
  'manyata tech park':     { lat: 13.0470, lng: 77.6210 },
  'bagmane tech park':     { lat: 12.9630, lng: 77.6690 },
  'ecospace':              { lat: 12.9290, lng: 77.6860 },
  'rga tech park':         { lat: 12.9350, lng: 77.6900 },
  'global village':        { lat: 12.8490, lng: 77.6630 },
  'infosys':               { lat: 12.8420, lng: 77.6580 },
  'wipro':                 { lat: 12.8360, lng: 77.6630 },

  // Hospitals
  'manipal hospital':      { lat: 12.9580, lng: 77.6470 },
  'st johns hospital':     { lat: 12.9280, lng: 77.6200 },
  'victoria hospital':     { lat: 12.9570, lng: 77.5730 },
  'nimhans':               { lat: 12.9430, lng: 77.5960 },
  'bowring hospital':      { lat: 12.9880, lng: 77.6050 },
  'fortis hospital':       { lat: 12.8960, lng: 77.5990 },
  'apollo hospital':       { lat: 12.8830, lng: 77.5960 },
  'narayana hospital':     { lat: 12.8790, lng: 77.5720 },
  'kidwai hospital':       { lat: 12.9420, lng: 77.5760 },
  'columbia asia':         { lat: 13.0070, lng: 77.5690 },
};

/**
 * Match the AI-returned location text against known Bengaluru landmarks.
 * Returns corrected { lat, lng } or null if no match found.
 */
function correctCoordinates(locationText, rawText) {
  const combined = `${locationText} ${rawText}`.toLowerCase();
  
  // Try longest matches first to avoid partial matches (e.g., "mg road" vs "road")
  const sortedLandmarks = Object.entries(BENGALURU_LANDMARKS)
    .sort((a, b) => b[0].length - a[0].length);

  for (const [name, coords] of sortedLandmarks) {
    if (combined.includes(name)) {
      console.log(`[AI] Location corrected: matched "${name}" → (${coords.lat}, ${coords.lng})`);
      return coords;
    }
  }
  return null;
}

/**
 * Sleep helper for retry delays.
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Calls Gemini API with automatic retry + exponential backoff on rate-limit (429) errors.
 */
async function callGeminiWithRetry(model, payload) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await model.generateContent(payload);
      return JSON.parse(result.response.text());
    } catch (error) {
      const is429 = error.status === 429
        || error.message?.includes('429')
        || error.message?.includes('Too Many Requests')
        || error.message?.includes('quota');

      if (is429 && attempt < MAX_RETRIES) {
        const delay = BASE_DELAY_MS * Math.pow(2, attempt - 1); // 5s, 10s, 20s
        console.warn(`[AI] Rate limited (429). Retry ${attempt}/${MAX_RETRIES} in ${delay / 1000}s...`);
        await sleep(delay);
        continue;
      }

      // Not a 429 or final attempt — rethrow
      throw error;
    }
  }
}

async function processIncidentText(raw_text, image_data) {
  // If no Gemini API key, use dynamic fallback
  if (!process.env.GEMINI_API_KEY) {
    console.log("Using dynamic fallback (No GEMINI_API_KEY found)");
    return {
      category: "General",
      severity: image_data ? "Critical" : "Moderate",
      location: "Bengaluru, Karnataka",
      lat: 12.9716 + (Math.random() * 0.05 - 0.025),
      lng: 77.5946 + (Math.random() * 0.05 - 0.025),
      people_count: 5,
      ai_explanation: `(Fallback Mode) Processed input: "${raw_text.substring(0, 50)}..." ${image_data ? '[Visual Evidence Included]' : ''} Please add your Gemini API Key to server/.env to enable real AI extraction.`
    };
  }

  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            category: { type: SchemaType.STRING, enum: ["Flood", "Landslide", "Cyclone", "Earthquake", "Fire", "Road Accident", "Building Collapse", "Medical Emergency", "Storm", "Industrial Hazard"] },
            severity: { type: SchemaType.STRING, enum: ["Critical", "Moderate", "Low"] },
            location: { type: SchemaType.STRING },
            lat: { type: SchemaType.NUMBER },
            lng: { type: SchemaType.NUMBER },
            people_count: { type: SchemaType.NUMBER },
            ai_explanation: { type: SchemaType.STRING }
          },
          required: ["category", "severity", "location", "lat", "lng", "people_count", "ai_explanation"]
        }
      }
    });

    const promptText = `
      Analyze this disaster response social media post.
      If an image is provided, heavily factor the visual severity into your assessment.
      Extract the emergency details into structured JSON.
      
      CRITICAL INSTRUCTION FOR 'location':
      Return the specific landmark, road, or area name as mentioned in the text (e.g., "MG Road", "Koramangala", "Silk Board Junction").
      Do NOT generalize to just "Bengaluru" if a specific place is mentioned.
      If no location is provided, default to "Bengaluru, Karnataka" with lat: 12.9716, lng: 77.5946.
      
      CRITICAL INSTRUCTION FOR 'ai_explanation':
      Do not use a generic sentence. You MUST explicitly detect and list the exact key disaster words (such as 'fire', 'water', 'flood', 'trapped', 'collapse', etc.) found in the raw text.
      Format the explanation dynamically, for example: "Semantic detection triggered on keywords '[word1]' and '[word2]'. Assessed as [Severity] priority due to [specific reason from text]."
      
      Post: "${raw_text}"
    `;

    let payload = [promptText];

    if (image_data) {
      // image_data format: "data:image/jpeg;base64,/9j/4AAQSkZ..."
      const matches = image_data.match(/^data:(.+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        payload.push({
          inlineData: {
            mimeType: matches[1],
            data: matches[2]
          }
        });
      }
    }

    const result = await callGeminiWithRetry(model, payload);

    // Post-process: correct coordinates using landmark lookup
    const corrected = correctCoordinates(result.location || '', raw_text);
    if (corrected) {
      result.lat = corrected.lat;
      result.lng = corrected.lng;
    }

    return result;
  } catch (error) {
    console.error("Gemini API failed after all retries:", error.message);

    // Provide a clean, user-friendly error message
    const isQuotaError = error.message?.includes('429')
      || error.message?.includes('quota')
      || error.message?.includes('Too Many Requests');

    const userMessage = isQuotaError
      ? `(Rate Limited) Gemini API quota temporarily exceeded. The system retried ${MAX_RETRIES} times but the limit persists. Please wait a minute and try again, or upgrade your API plan at https://ai.google.dev.`
      : `(Error) AI processing failed: ${error.message?.substring(0, 120)}`;

    return {
      category: "General",
      severity: image_data ? "Critical" : "Moderate",
      location: "Bengaluru, Karnataka",
      lat: 12.9716,
      lng: 77.5946,
      people_count: 0,
      ai_explanation: userMessage
    };
  }
}

module.exports = { processIncidentText };
