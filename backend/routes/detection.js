const express = require('express');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads (memory storage)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 500 * 1024 * 1024, // 500MB max
    }
});

// Python ML service URL
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

// @desc    Detect objects in CCTV footage
// @route   POST /api/detection/detect
// @access  Public
router.post('/detect', upload.fields([
    { name: 'query', maxCount: 1 },
    { name: 'cctv', maxCount: 1 }
]), async (req, res) => {
    try {
        if (!req.files || !req.files.query || !req.files.cctv) {
            return res.status(400).json({
                success: false,
                message: 'Both query image and CCTV footage are required'
            });
        }

        const queryFile = req.files.query[0];
        const cctvFile = req.files.cctv[0];
        const threshold = req.body.threshold || 0.75;

        // Create form data to send to Python service
        const formData = new FormData();
        formData.append('query', queryFile.buffer, {
            filename: queryFile.originalname,
            contentType: queryFile.mimetype
        });
        formData.append('cctv', cctvFile.buffer, {
            filename: cctvFile.originalname,
            contentType: cctvFile.mimetype
        });
        formData.append('threshold', threshold);

        // Forward request to Python ML service
        const response = await axios.post(`${ML_SERVICE_URL}/api/detect`, formData, {
            headers: {
                ...formData.getHeaders()
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            timeout: 300000 // 5 minutes timeout
        });

        // Return results from Python service
        res.json(response.data);

    } catch (error) {
        console.error('Detection error:', error.message);

        if (error.response) {
            // Python service returned an error
            return res.status(error.response.status).json(error.response.data);
        }

        if (error.code === 'ECONNREFUSED') {
            return res.status(503).json({
                success: false,
                message: 'ML service is not available. Please ensure the Python detection server is running.'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Detection service error',
            error: error.message
        });
    }
});

// @desc    Check ML service health
// @route   GET /api/detection/health
// @access  Public
router.get('/health', async (req, res) => {
    try {
        const response = await axios.get(`${ML_SERVICE_URL}/api/health`, {
            timeout: 5000
        });
        res.json({
            success: true,
            ml_service: response.data
        });
    } catch (error) {
        res.status(503).json({
            success: false,
            message: 'ML service unavailable',
            error: error.message
        });
    }
});

// @desc    Save detection result to user profile
// @route   POST /api/detection/save
// @access  Private
router.post('/save', protect, async (req, res) => {
    try {
        const {
            queryImage,
            cctvVideo,
            totalMatches,
            highestScore,
            framesAnalyzed,
            thresholdUsed,
            snapshots,
            beforeSnapshot,
            afterSnapshot,
            objectDetected,
            movementDetected
        } = req.body;

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Create detection entry
        const detectionEntry = {
            queryImage,
            cctvVideo,
            detectionDate: new Date(),
            totalMatches: totalMatches || 0,
            highestScore: highestScore || 0,
            framesAnalyzed: framesAnalyzed || 0,
            thresholdUsed: thresholdUsed || 0.6,
            snapshots: snapshots || [],
            beforeSnapshot: beforeSnapshot || null,
            afterSnapshot: afterSnapshot || null,
            objectDetected: objectDetected || false,
            movementDetected: movementDetected || false
        };

        // Add to detection history
        user.detectionHistory.push(detectionEntry);

        // Keep only last 50 detections to prevent database bloat
        if (user.detectionHistory.length > 50) {
            user.detectionHistory = user.detectionHistory.slice(-50);
        }

        await user.save();

        res.status(201).json({
            success: true,
            message: 'Detection result saved to profile',
            detectionId: user.detectionHistory[user.detectionHistory.length - 1]._id,
            data: detectionEntry
        });

    } catch (error) {
        console.error('Save detection error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

// @desc    Get user's detection history
// @route   GET /api/detection/history
// @access  Private
router.get('/history', protect, async (req, res) => {
    try {
        const { limit = 10, skip = 0 } = req.query;

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Sort by detection date descending (newest first)
        const history = user.detectionHistory
            .sort((a, b) => b.detectionDate - a.detectionDate)
            .slice(parseInt(skip), parseInt(skip) + parseInt(limit));

        res.json({
            success: true,
            count: history.length,
            total: user.detectionHistory.length,
            data: history
        });

    } catch (error) {
        console.error('Get detection history error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Get specific detection result
// @route   GET /api/detection/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const detection = user.detectionHistory.id(req.params.id);
        if (!detection) {
            return res.status(404).json({
                success: false,
                message: 'Detection not found'
            });
        }

        res.json({
            success: true,
            data: detection
        });

    } catch (error) {
        console.error('Get detection error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Delete detection from history
// @route   DELETE /api/detection/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const detection = user.detectionHistory.id(req.params.id);
        if (!detection) {
            return res.status(404).json({
                success: false,
                message: 'Detection not found'
            });
        }

        // Remove detection
        detection.remove();
        await user.save();

        res.json({
            success: true,
            message: 'Detection deleted successfully'
        });

    } catch (error) {
        console.error('Delete detection error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

module.exports = router;
