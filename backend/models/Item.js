const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Item title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Item description is required'],
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'Electronics',
      'Clothing',
      'Accessories',
      'Books',
      'Sports Equipment',
      'Personal Items',
      'Other'
    ]
  },
  type: {
    type: String,
    required: [true, 'Item type is required'],
    enum: ['lost', 'found']
  },
  status: {
    type: String,
    enum: ['active', 'matched', 'returned', 'expired', 'cancelled'],
    default: 'active'
  },
  location: {
    name: {
      type: String,
      required: [true, 'Location name is required'],
      trim: true
    },
    coordinates: {
      lat: Number,
      lng: Number
    },
    building: String,
    room: String
  },
  dateReported: {
    type: Date,
    default: Date.now
  },
  dateLost: {
    type: Date,
    required: function () {
      return this.type === 'lost';
    }
  },
  dateFound: {
    type: Date,
    required: function () {
      return this.type === 'found';
    }
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    publicId: String,
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
    default: null
  },
  contactInfo: {
    phone: String,
    email: String
  },
  // Verification system for lost items
  verification: {
    whereFound: {
      type: String,
      trim: true,
      maxlength: [200, 'Where found cannot exceed 200 characters']
    },
    uniqueFeature1: {
      type: String,
      trim: true,
      maxlength: [200, 'Unique feature cannot exceed 200 characters']
    },
    uniqueFeature2: {
      type: String,
      trim: true,
      maxlength: [200, 'Unique feature cannot exceed 200 characters']
    },
    uniqueFeature3: {
      type: String,
      trim: true,
      maxlength: [200, 'Unique feature cannot exceed 200 characters']
    }
  },
  // Claim verification tracking
  claimAttempts: {
    type: Map,
    of: {
      attempts: { type: Number, default: 0 },
      lastAttempt: Date,
      verified: { type: Boolean, default: false }
    },
    default: {}
  },
  claimedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  claimedAt: {
    type: Date,
    default: null
  },
  views: {
    type: Number,
    default: 0
  },
  likes: {
    type: Number,
    default: 0
  },
  expiresAt: {
    type: Date,
    default: function () {
      return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    }
  }
}, {
  timestamps: true
});

// Indexes
itemSchema.index({ type: 1, status: 1 });
itemSchema.index({ category: 1 });
itemSchema.index({ reporter: 1 });
itemSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Item', itemSchema);
