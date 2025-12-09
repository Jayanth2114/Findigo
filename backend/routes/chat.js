const express = require('express');
const { generateAIResponse } = require('../services/aiService');

const router = express.Router();

// @desc    Send message to AI chatbot
// @route   POST /api/chat
// @access  Public
router.post('/', async (req, res) => {
    try {
        const { message, conversationHistory } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Message is required'
            });
        }

        // Generate AI response based on user message
        const aiResponse = generateAIResponse(message.trim());

        res.json({
            success: true,
            response: aiResponse,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process your message. Please try again.',
            error: error.message
        });
    }
});

module.exports = router;
