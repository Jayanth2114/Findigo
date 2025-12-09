const express = require('express');
const { body, validationResult } = require('express-validator');
const ChatHistory = require('../models/ChatHistory');
const { protect } = require('../middleware/auth');
const stringSimilarity = require('string-similarity');

const router = express.Router();

// Knowledge base for the chatbot
const knowledgeBase = [
  {
    question: "How do I report a lost item?",
    answer: "To report a lost item, go to the 'Report Lost' page, fill in the item details including name, category, description, location, and date lost. You can also upload images. You'll earn 50 points for reporting a lost item.",
    keywords: ["report", "lost", "item", "how", "submit"]
  },
  {
    question: "How do I report a found item?",
    answer: "To report a found item, go to the 'Report Found' page, provide item details and a verification text (secret clue). You'll earn 5 community points for reporting a found item.",
    keywords: ["report", "found", "item", "how", "submit"]
  },
  {
    question: "How does the claim verification work?",
    answer: "When claiming a found item, you need to provide the verification text that matches what the finder entered. Our AI system uses text similarity analysis to verify your claim. If the similarity is 80% or higher, the claim is successful.",
    keywords: ["claim", "verification", "verify", "how", "work"]
  },
  {
    question: "How do I earn points?",
    answer: "You earn points by: Reporting a lost item (50 points), Reporting a found item (5 points), Successfully claiming an item (5 points), Having your found item claimed (10 points). Points help you rank on the leaderboard!",
    keywords: ["points", "earn", "how", "reward", "score"]
  },
  {
    question: "What is AI detection?",
    answer: "AI detection allows you to upload an image of your lost item and a CCTV video. Our AI system will analyze the video frames to detect if your item appears, track its movement, and capture screenshots when detected.",
    keywords: ["ai", "detection", "cctv", "video", "what"]
  },
  {
    question: "How do I search for lost items?",
    answer: "Use the 'Search Lost' page to search by keyword, category, or location. You can filter results and browse through active lost item reports.",
    keywords: ["search", "lost", "items", "find", "how"]
  },
  {
    question: "What categories are available?",
    answer: "Available categories include: Electronics, Clothing, Accessories, Books, Sports Equipment, Personal Items, and Other.",
    keywords: ["categories", "category", "types", "what"]
  },
  {
    question: "How do notifications work?",
    answer: "You'll receive notifications when: A new lost item is reported, A new found item is reported, Someone successfully claims your item, Your AI detection completes. Notifications appear in real-time and via email.",
    keywords: ["notifications", "alerts", "how", "work"]
  }
];

/**
 * Convert text to simple embeddings (keyword-based for now)
 * In production, use sentence-transformers or MiniLM
 */
const textToEmbedding = (text) => {
  const normalized = text.toLowerCase().trim();
  const words = normalized.split(/\s+/).filter(w => w.length > 2);
  return words;
};

/**
 * Find best matching answer from knowledge base
 */
const findBestAnswer = (userQuestion) => {
  const questionWords = textToEmbedding(userQuestion);
  let bestMatch = null;
  let bestScore = 0;

  for (const entry of knowledgeBase) {
    // Check question similarity
    const questionSimilarity = stringSimilarity.compareTwoStrings(
      userQuestion.toLowerCase(),
      entry.question.toLowerCase()
    );

    // Check keyword matching
    const entryKeywords = entry.keywords.map(k => k.toLowerCase());
    const matchingKeywords = questionWords.filter(w => 
      entryKeywords.some(k => k.includes(w) || w.includes(k))
    );
    const keywordScore = matchingKeywords.length / Math.max(questionWords.length, entryKeywords.length);

    // Combined score
    const score = Math.max(questionSimilarity, keywordScore * 0.8);

    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  // Threshold for matching
  if (bestScore >= 0.3) {
    return {
      answer: bestMatch.answer,
      confidence: bestScore,
      source: bestMatch.question
    };
  }

  // Fallback response
  return {
    answer: "I'm here to help with questions about reporting lost/found items, claiming items, earning points, AI detection, and using the platform. Could you rephrase your question?",
    confidence: 0,
    source: "fallback"
  };
};

// @desc    Chatbot query
// @route   POST /api/chatbot/query
// @access  Private
router.post('/query', [
  protect,
  body('question').trim().isLength({ min: 3, max: 500 }).withMessage('Question must be between 3 and 500 characters'),
  body('sessionId').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { question, sessionId } = req.body;
    const userId = req.user.id;

    // Generate session ID if not provided
    const chatSessionId = sessionId || `session_${userId}_${Date.now()}`;

    // Find best answer
    const result = findBestAnswer(question);

    // Get or create chat history
    let chatHistory = await ChatHistory.findOne({
      user: userId,
      sessionId: chatSessionId,
      isActive: true
    });

    if (!chatHistory) {
      chatHistory = await ChatHistory.create({
        user: userId,
        sessionId: chatSessionId,
        messages: [],
        context: {}
      });
    }

    // Add user message
    chatHistory.messages.push({
      role: 'user',
      content: question,
      timestamp: new Date()
    });

    // Add assistant response
    chatHistory.messages.push({
      role: 'assistant',
      content: result.answer,
      timestamp: new Date(),
      metadata: {
        confidence: result.confidence,
        source: result.source
      }
    });

    await chatHistory.save();

    res.json({
      success: true,
      data: {
        answer: result.answer,
        confidence: Math.round(result.confidence * 100),
        sessionId: chatSessionId,
        source: result.source
      }
    });
  } catch (error) {
    console.error('Chatbot query error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get chat history
// @route   GET /api/chatbot/history
// @access  Private
router.get('/history', protect, async (req, res) => {
  try {
    const { sessionId, limit = 10 } = req.query;
    const userId = req.user.id;

    const query = { user: userId, isActive: true };
    if (sessionId) query.sessionId = sessionId;

    const chatHistories = await ChatHistory.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .select('sessionId messages createdAt');

    res.json({
      success: true,
      count: chatHistories.length,
      data: chatHistories
    });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Clear chat session
// @route   DELETE /api/chatbot/session/:sessionId
// @access  Private
router.delete('/session/:sessionId', protect, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    await ChatHistory.updateOne(
      { user: userId, sessionId },
      { isActive: false }
    );

    res.json({
      success: true,
      message: 'Chat session cleared'
    });
  } catch (error) {
    console.error('Clear chat session error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;

