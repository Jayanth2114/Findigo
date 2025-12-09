const express = require('express');
const { body, validationResult } = require('express-validator');
const AIDetection = require('../models/AIDetection');
const { protect } = require('../middleware/auth');
const { uploadItemImage, uploadCCTVVideo, uploadAIScreenshot } = require('../utils/storage');
const { notifyAIDetectionComplete } = require('../utils/notifications');
const multer = require('multer');
const FormData = require('form-data');
const axios = require('axios');

const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB limit

/**
 * Call Python AI microservice for video processing
 * This is a placeholder - you'll need to implement the actual Python service
 */
const callAIService = async (itemImageUrl, videoUrl) => {
  try {
    // In production, this would call your Python microservice
    // For now, we'll simulate the response
    const pythonServiceUrl = process.env.PYTHON_AI_SERVICE_URL || 'http://localhost:8000';
    
    // If Python service is available, call it
    if (process.env.PYTHON_AI_SERVICE_URL) {
      const response = await axios.post(`${pythonServiceUrl}/detect`, {
        item_image_url: itemImageUrl,
        video_url: videoUrl
      }, {
        timeout: 300000 // 5 minutes timeout for video processing
      });
      return response.data;
    }

    // Fallback: Simulate AI detection (for development)
    // In production, remove this and ensure Python service is running
    return {
      detected: Math.random() > 0.5, // Random for demo
      confidence: Math.random() * 0.3 + 0.7, // 70-100% confidence
      screenshots: [
        {
          url: itemImageUrl, // Placeholder
          timestamp: 10.5,
          frame_number: 300,
          description: "Item detected in frame"
        }
      ],
      detection_logs: [
        {
          timestamp: new Date().toISOString(),
          frame: 300,
          action: "item_detected",
          details: { confidence: 0.85 }
        }
      ],
      tracking_data: {
        frames_analyzed: 1000,
        detection_count: 1
      }
    };
  } catch (error) {
    console.error('AI service error:', error);
    throw new Error('AI detection service unavailable');
  }
};

// @desc    Upload video for AI detection
// @route   POST /api/ai/upload-video
// @access  Private
router.post('/upload-video', [
  protect,
  upload.fields([
    { name: 'item_image', maxCount: 1 },
    { name: 'video_clip', maxCount: 1 }
  ])
], async (req, res) => {
  try {
    if (!req.files || !req.files.item_image || !req.files.video_clip) {
      return res.status(400).json({
        success: false,
        message: 'Both item image and video clip are required'
      });
    }

    const itemImageFile = req.files.item_image[0];
    const videoFile = req.files.video_clip[0];
    const userId = req.user.id;

    // Create AI detection record
    let detection = await AIDetection.create({
      user: userId,
      status: 'pending',
      itemImage: { url: 'pending' },
      videoClip: { url: 'pending' }
    });

    try {
      // Upload item image
      const itemImageResult = await uploadItemImage(itemImageFile.buffer, 'ai-detections');
      
      // Upload video
      const videoResult = await uploadCCTVVideo(videoFile.buffer);

      // Update detection with URLs
      detection.itemImage = {
        url: itemImageResult.url,
        publicId: itemImageResult.publicId
      };
      detection.videoClip = {
        url: videoResult.url,
        publicId: videoResult.publicId,
        duration: videoResult.duration,
        frameCount: Math.floor((videoResult.duration || 0) * 30) // Assuming 30 fps
      };
      detection.status = 'processing';
      await detection.save();

      // Call Python AI service (async - don't wait)
      const startTime = Date.now();
      callAIService(itemImageResult.url, videoResult.url)
        .then(async (aiResults) => {
          // Process screenshots
          const screenshots = [];
          if (aiResults.screenshots && aiResults.screenshots.length > 0) {
            // In production, download screenshots from AI service and upload to storage
            // For now, use placeholder URLs
            for (const screenshot of aiResults.screenshots) {
              screenshots.push({
                url: screenshot.url || itemImageResult.url,
                timestamp: screenshot.timestamp || 0,
                frameNumber: screenshot.frame_number || 0,
                description: screenshot.description || 'Item detected'
              });
            }
          }

          // Update detection with results
          detection.status = 'completed';
          detection.results = {
            detected: aiResults.detected || false,
            confidence: aiResults.confidence || 0,
            screenshots: screenshots,
            detectionLogs: aiResults.detection_logs || [],
            trackingData: aiResults.tracking_data || {}
          };
          detection.processingTime = Date.now() - startTime;
          await detection.save();

          // Send notification
          if (req.io) {
            await notifyAIDetectionComplete(userId, detection, req.io);
          }
        })
        .catch(async (error) => {
          console.error('AI processing error:', error);
          detection.status = 'failed';
          detection.error = {
            message: error.message,
            timestamp: new Date()
          };
          await detection.save();
        });

      // Return immediate response
      res.status(202).json({
        success: true,
        message: 'Video uploaded successfully. AI detection is processing...',
        data: {
          detectionId: detection._id,
          status: 'processing',
          itemImageUrl: itemImageResult.url,
          videoUrl: videoResult.url
        }
      });
    } catch (uploadError) {
      detection.status = 'failed';
      detection.error = {
        message: uploadError.message,
        timestamp: new Date()
      };
      await detection.save();

      throw uploadError;
    }
  } catch (error) {
    console.error('Upload video error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error'
    });
  }
});

// @desc    Get AI detection status
// @route   GET /api/ai/detection/:id
// @access  Private
router.get('/detection/:id', protect, async (req, res) => {
  try {
    const detection = await AIDetection.findOne({
      _id: req.params.id,
      user: req.user.id
    });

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

// @desc    Get user's AI detection history
// @route   GET /api/ai/history
// @access  Private
router.get('/history', protect, async (req, res) => {
  try {
    const { limit = 20, skip = 0 } = req.query;

    const detections = await AIDetection.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await AIDetection.countDocuments({ user: req.user.id });

    res.json({
      success: true,
      count: detections.length,
      total,
      data: detections
    });
  } catch (error) {
    console.error('Get AI history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;

