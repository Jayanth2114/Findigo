const express = require('express');
const { body, validationResult } = require('express-validator');
const Item = require('../models/Item');
const User = require('../models/User');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @desc    Get all items
// @route   GET /api/items
// @access  Public
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { type, status = 'active', category, limit = 50, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const query = { status };
    if (type) query.type = type;
    if (category) query.category = category;

    const items = await Item.find(query)
      .populate('reporter', 'firstName lastName email studentId')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: items.length,
      data: items
    });
  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get single item
// @route   GET /api/items/:id
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate('reporter', 'firstName lastName email studentId department');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    await Item.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });

    res.json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create new item
// @route   POST /api/items
// @access  Public (optionally authenticated)
router.post('/', [
  optionalAuth,
  body('title').trim().isLength({ min: 3, max: 100 }),
  body('description').trim().isLength({ min: 10, max: 1000 }),
  body('category').isIn([
    'Electronics', 'Clothing', 'Accessories', 'Books',
    'Sports Equipment', 'Personal Items', 'Other'
  ]),
  body('type').isIn(['lost', 'found']),
  body('location.name').trim().isLength({ min: 3, max: 100 })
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

    const { title, description, category, type, location, contactInfo, verification, images } = req.body;

    const dateField = type === 'lost' ? 'dateLost' : 'dateFound';
    const dateValue = req.body[dateField] || new Date();

    // Create item
    const item = await Item.create({
      title,
      description,
      category,
      type,
      location,
      contactInfo,
      verification: type === 'lost' ? verification : undefined, // Only for lost items
      images: images || [],
      reporter: req.user ? req.user.id : null, // Allow anonymous reporting
      [dateField]: dateValue
    });

    // Populate reporter if exists
    if (req.user) {
      await item.populate('reporter', 'firstName lastName email studentId');

      // Award 50 points for reporting (only for authenticated users)
      const user = await User.findById(req.user.id);
      await user.addPoints(50, `Reported ${type} item: ${title}`);
      await User.findByIdAndUpdate(req.user.id, {
        $inc: { itemsReported: 1 },
        lastActivityDate: new Date()
      });
    }

    // Send notification if found item
    if (type === 'found' && req.io) {
      req.io.emit('new-found-item', {
        message: `A new item has been found: ${title}`,
        item: {
          id: item._id,
          title: item.title,
          category: item.category,
          location: item.location?.name
        }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Item created successfully',
      data: item
    });
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update item status (for claiming)
// @route   PUT /api/items/:id/claim
// @access  Private
router.put('/:id/claim', protect, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    if (item.claimedBy) {
      return res.status(400).json({
        success: false,
        message: 'Item already claimed'
      });
    }

    // Award 100 points to reporter when item is claimed
    const reporter = await User.findById(item.reporter);
    if (reporter) {
      await reporter.addPoints(100, `Item "${item.title}" was successfully claimed`);
    }

    item.claimedBy = req.user.id;
    item.claimedAt = new Date();
    item.status = 'matched';
    await item.save();

    res.json({
      success: true,
      message: 'Item claimed successfully',
      data: item
    });
  } catch (error) {
    console.error('Claim item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Verify claim attempt with description matching
// @route   POST /api/items/:id/verify
// @access  Public
router.post('/:id/verify', [
  body('userDescription').trim().isLength({ min: 10, max: 1000 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Description must be between 10 and 1000 characters',
        errors: errors.array()
      });
    }

    const item = await Item.findById(req.params.id)
      .populate('reporter', 'firstName lastName email contactInfo');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    if (item.status === 'matched' || item.claimedBy) {
      return res.status(400).json({
        success: false,
        message: 'Item already claimed'
      });
    }

    const { userDescription, sessionId = 'anonymous' } = req.body;

    // Initialize or get claim attempts for this session
    const attemptKey = sessionId;
    const currentAttempts = item.claimAttempts.get(attemptKey) || {
      attempts: 0,
      lastAttempt: null,
      verified: false
    };

    // Check if max attempts reached
    if (currentAttempts.attempts >= 6) {
      return res.status(403).json({
        success: false,
        message: 'Maximum verification attempts reached',
        attemptsRemaining: 0
      });
    }

    // Calculate similarity using string-similarity
    const stringSimilarity = require('string-similarity');
    const similarity = stringSimilarity.compareTwoStrings(
      item.description.toLowerCase().trim(),
      userDescription.toLowerCase().trim()
    );
    const accuracy = Math.round(similarity * 100);

    // Update attempts
    currentAttempts.attempts += 1;
    currentAttempts.lastAttempt = new Date();

    const attemptsRemaining = 6 - currentAttempts.attempts;

    // Check if verified (>= 90% accuracy)
    if (accuracy >= 90) {
      currentAttempts.verified = true;
      item.claimAttempts.set(attemptKey, currentAttempts);
      await item.save();

      // Prepare owner contact information
      const ownerContact = {
        email: item.reporter?.email || item.contactInfo?.email || 'Not available',
        phone: item.reporter?.contactInfo?.phone || item.contactInfo?.phone || 'Not available',
        name: item.reporter ? `${item.reporter.firstName} ${item.reporter.lastName}` : 'Anonymous'
      };

      return res.json({
        success: true,
        verified: true,
        accuracy,
        attemptsRemaining,
        message: 'Verification successful! You can contact the owner.',
        ownerContact
      });
    }

    // Not verified - save attempts and return result
    item.claimAttempts.set(attemptKey, currentAttempts);
    await item.save();

    res.json({
      success: true,
      verified: false,
      accuracy,
      attemptsRemaining,
      message: attemptsRemaining > 0
        ? `Not quite right. You have ${attemptsRemaining} attempt${attemptsRemaining !== 1 ? 's' : ''} remaining.`
        : 'Maximum attempts reached. Please contact support if you believe this is your item.'
    });

  } catch (error) {
    console.error('Verify claim error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
