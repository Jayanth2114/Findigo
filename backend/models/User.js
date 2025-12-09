const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: function () {
      return !this.googleAuthId; // Only required if not using Google OAuth
    },
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  googleAuthId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  profilePicture: {
    type: String,
    default: null
  },
  studentId: {
    type: String,
    required: [true, 'Student ID is required'],
    unique: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    enum: [
      'Computer Science',
      'Electronics & Communication',
      'Mechanical Engineering',
      'Civil Engineering',
      'Electrical Engineering',
      'Information Technology',
      'Aerospace Engineering',
      'Chemical Engineering',
      'Other'
    ]
  },
  year: {
    type: String,
    required: [true, 'Academic year is required'],
    enum: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate']
  },
  avatar: {
    type: String,
    default: null
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: null
  },
  // Points system: 0 on registration, 50 for reporting, 100 for claimed items
  points: {
    type: Number,
    default: 0,
    min: 0
  },
  rank: {
    type: Number,
    default: 0
  },
  itemsReported: {
    type: Number,
    default: 0
  },
  itemsReturned: {
    type: Number,
    default: 0
  },
  currentStreak: {
    type: Number,
    default: 0
  },
  longestStreak: {
    type: Number,
    default: 0
  },
  lastActivityDate: {
    type: Date,
    default: null
  },
  // Detection History: Store all CCTV detection results with snapshots
  detectionHistory: [{
    queryImage: {
      type: String,  // URL or base64 of uploaded query image
      default: null
    },
    cctvVideo: {
      type: String,  // Original video filename or URL
      default: null
    },
    detectionDate: {
      type: Date,
      default: Date.now
    },
    totalMatches: {
      type: Number,
      default: 0
    },
    highestScore: {
      type: Number,
      default: 0
    },
    framesAnalyzed: {
      type: Number,
      default: 0
    },
    thresholdUsed: {
      type: Number,
      default: 0.6
    },
    snapshots: [{
      frame: Number,           // Frame number in video
      timestamp: Number,       // Time in seconds
      similarity: Number,      // Similarity score (0-1)
      imageUrl: String,        // Base64 or Cloudinary URL of snapshot
      bbox: [Number],          // Bounding box coordinates [x1, y1, x2, y2]
      confidence: Number       // YOLO confidence score
    }],
    beforeSnapshot: {
      frame: Number,
      timestamp: Number,
      similarity: Number,
      imageUrl: String,
      bbox: [Number]
    },
    afterSnapshot: {
      frame: Number,
      timestamp: Number,
      similarity: Number,
      imageUrl: String,
      bbox: [Number],
      movementDelta: Number    // Movement in pixels
    },
    objectDetected: {
      type: Boolean,
      default: false
    },
    movementDetected: {
      type: Boolean,
      default: false
    }
  }]
}, {
  timestamps: true
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ studentId: 1 });
userSchema.index({ points: -1 });

// Hash password before saving (only if password exists and is modified)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update rank
userSchema.methods.updateRank = async function () {
  const usersWithMorePoints = await this.constructor.countDocuments({
    points: { $gt: this.points }
  });
  this.rank = usersWithMorePoints + 1;
  await this.save();
};

// Add points
userSchema.methods.addPoints = async function (points, reason) {
  this.points += points;
  await this.updateRank();
  return this;
};

// Remove password from JSON
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  return user;
};

module.exports = mongoose.model('User', userSchema);
