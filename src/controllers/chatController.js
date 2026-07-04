const asyncHandler = require('express-async-handler');
const crypto = require('crypto');
const Property = require('../models/Property');
const ChatConversation = require('../models/ChatConversation');
const { getChatReply } = require('../services/geminiService');
const { ApiError, success } = require('../utils/apiResponse');

// @route POST /api/chat
// @desc  Send a message to the Neri AI assistant (Gemini-powered)
// @access Public
// body: { message: string, history?: [{role, text}], sessionId?: string }
const sendMessage = asyncHandler(async (req, res) => {
  const { message, history = [], sessionId } = req.body;

  if (!message || !message.trim()) {
    throw new ApiError(400, 'A non-empty "message" field is required.');
  }

  const activeSessionId = sessionId || crypto.randomUUID();

  // Ground the model with real, current, available listings only
  const properties = await Property.find({ status: 'published', isAvailable: true })
    .sort('-isFeatured -createdAt')
    .limit(8)
    .select('name area type pricePerNight pricePerMonth amenities isAvailable');

  const reply = await getChatReply(message.trim(), history, properties);

  // Persist conversation for lead-review purposes (best-effort, never blocks the reply)
  ChatConversation.findOneAndUpdate(
    { sessionId: activeSessionId },
    {
      $push: {
        messages: {
          $each: [
            { role: 'user', text: message.trim() },
            { role: 'model', text: reply.text }
          ]
        }
      }
    },
    { upsert: true, new: true }
  ).catch((err) => console.error('[chatController] Failed to persist conversation:', err.message));

  success(res, 200, {
    sessionId: activeSessionId,
    reply: reply.text,
    aiPowered: reply.aiPowered,
    suggestedProperties: properties.slice(0, 3)
  });
});

// @route GET /api/chat/conversations
// @desc  List chatbot conversations (leads) for review
// @access Private/Admin
const getConversations = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    ChatConversation.find()
      .sort('-updatedAt')
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    ChatConversation.countDocuments()
  ]);

  success(res, 200, items, { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
});

module.exports = { sendMessage, getConversations };
