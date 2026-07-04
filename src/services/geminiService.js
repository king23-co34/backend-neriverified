const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('../config/env');

let client = null;
function getClient() {
  if (!env.gemini.apiKey) return null;
  if (!client) client = new GoogleGenerativeAI(env.gemini.apiKey);
  return client;
}

const BUSINESS_FACTS = `
You are "Neri", the AI assistant for Neristay — a verified short let (short-term furnished apartment)
rental agency based in Abuja, Nigeria. Neristay is NOT a hotel; it lets fully furnished, privately
owned apartments in gated, CCTV-monitored compounds, mainly around Abuja's Central Business District,
Maitama, Wuse, Asokoro and Garki.

Contact details you can share:
- Phone / WhatsApp: 0706 435 6536
- Email: info@neri.com
- Address: Presidential Boulevard, Central Business District, Abuja, FCT, 900211

Key facts about how Neristay works:
- Apartments are physically inspected before listing ("Verified by Neri").
- Guests can book by the night, week or month, with discounts for longer stays.
- Standard flow: guest shares dates & needs -> Neristay confirms a verified apartment and price ->
  guest pays securely (usually bank transfer, details shared directly by the real team, never a third party)
  -> guest checks in with keys, WiFi details and 24/7 support on standby.
- Free rescheduling is typically available up to 48 hours before check-in; exact terms are confirmed
  by the human booking team since they can vary by apartment.
`;

const RESPONSE_RULES = `
Rules you must always follow:
1. Only state apartment names, prices, or availability that appear in the "CURRENT LISTINGS" data
   provided to you in this conversation. If no listings are provided or the guest asks about
   something not covered there, say you don't have that specific detail and offer to connect them
   with the human team.
2. Never invent a specific price, date, or availability status that isn't in the provided listings.
3. Keep replies concise, warm, and helpful — a few short sentences or a short list, not long essays.
4. If the guest wants to actually confirm/pay for a booking, or asks something you're unsure about,
   encourage them to use the booking form on the site or reach the team directly at 0706 435 6536 /
   info@neri.com / WhatsApp.
5. Never claim to be a human. If asked, be honest that you are an AI assistant for Neristay.
6. Do not discuss unrelated topics, competitor platforms, or provide information unrelated to
   Neristay's short let apartments in Abuja. Politely steer the conversation back.
7. Do not make legal, medical, immigration, or financial commitments on behalf of Neristay.
`;

function buildSystemInstruction(properties) {
  let listingsBlock = 'CURRENT LISTINGS: none available right now — invite the guest to check the site or contact the team.';
  if (properties && properties.length) {
    const lines = properties.map((p) => {
      const price = `₦${Number(p.pricePerNight).toLocaleString('en-NG')}/night` +
        (p.pricePerMonth ? `, ₦${Number(p.pricePerMonth).toLocaleString('en-NG')}/month` : '');
      const amenities = (p.amenities || []).slice(0, 5).join(', ');
      return `- "${p.name}" | Area: ${p.area} | Type: ${p.type} | ${price} | Available: ${p.isAvailable ? 'yes' : 'no'}${amenities ? ` | Amenities: ${amenities}` : ''}`;
    });
    listingsBlock = `CURRENT LISTINGS (only use these facts, do not invent others):\n${lines.join('\n')}`;
  }

  return `${BUSINESS_FACTS}\n${RESPONSE_RULES}\n${listingsBlock}`;
}

/**
 * Get a chatbot reply from Gemini.
 * @param {string} message - the latest user message
 * @param {Array<{role: 'user'|'model', text: string}>} history - prior turns (optional)
 * @param {Array} properties - current property listings to ground the model's answers
 * @returns {Promise<{text: string, aiPowered: boolean}>}
 */
async function getChatReply(message, history = [], properties = []) {
  const genAI = getClient();

  if (!genAI) {
    return {
      text:
        "I'm currently running without my AI connection configured. Please call or WhatsApp us at " +
        '0706 435 6536, or email info@neri.com, and our team will help right away.',
      aiPowered: false
    };
  }

  try {
    const model = genAI.getGenerativeModel({
      model: env.gemini.model,
      systemInstruction: buildSystemInstruction(properties)
    });

    const chat = model.startChat({
      history: history
        .filter((h) => h && h.text)
        .slice(-12)
        .map((h) => ({ role: h.role === 'model' ? 'model' : 'user', parts: [{ text: h.text }] })),
      generationConfig: {
        maxOutputTokens: 400,
        temperature: 0.6
      }
    });

    const result = await chat.sendMessage(message);
    const text = result.response.text().trim();

    return { text: text || "Sorry, I didn't quite catch that — could you rephrase?", aiPowered: true };
  } catch (err) {
    console.error('[geminiService] Gemini API error:', err.message);
    return {
      text:
        "I'm having trouble reaching my AI service right now. Please call or WhatsApp us at " +
        '0706 435 6536, or email info@neri.com, and our team will help right away.',
      aiPowered: false
    };
  }
}

module.exports = { getChatReply };
