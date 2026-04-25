const { GoogleGenerativeAI, SchemaType } = require("@google/generative-ai");
const dotenv = require('dotenv');
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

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
      model: "gemini-2.5-flash",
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
      If a location is mentioned, try to map it to coordinates near Bengaluru, India. 
      If no location is provided, default to somewhere in Bengaluru (lat: 12.9716, lng: 77.5946).
      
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

    const result = await model.generateContent(payload);
    return JSON.parse(result.response.text());
  } catch (error) {
    console.error("Gemini API failed, using dynamic fallback:", error);
    return {
      category: "General",
      severity: image_data ? "Critical" : "Moderate",
      location: "Bengaluru, Karnataka",
      lat: 12.9716,
      lng: 77.5946,
      people_count: 0,
      ai_explanation: `(Error) Gemini failed to process: ${error.message}`
    };
  }
}

module.exports = { processIncidentText };
