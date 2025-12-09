const mongoose = require('mongoose');

const aiDetectionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  itemImage: {
    url: {
      type: String,
      required: true
    },
    publicId: String
  },
  videoClip: {
    url: {
      type: String,
      required: true
    },
    publicId: String,
    duration: Number,
    frameCount: Number
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  results: {
    detected: {
      type: Boolean,
      default: false
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1
    },
    screenshots: [{
      url: String,
      publicId: String,
      timestamp: Number,
      frameNumber: Number,
      description: String
    }],
    detectionLogs: [{
      timestamp: Date,
      frame: Number,
      action: String,
      details: mongoose.Schema.Types.Mixed
    }],
    trackingData: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  processingTime: {
    type: Number, // in milliseconds
    default: null
  },
  error: {
    message: String,
    stack: String,
    timestamp: Date
  }
}, {
  timestamps: true
});

// Indexes
aiDetectionSchema.index({ user: 1, createdAt: -1 });
aiDetectionSchema.index({ status: 1 });

module.exports = mongoose.model('AIDetection', aiDetectionSchema);

