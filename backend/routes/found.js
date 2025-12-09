const express = require('express');
const { body, validationResult } = require('express-validator');
const Item = require('../models/Item');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { notifyFoundItemReported } = require('../utils/notifications');

const router = express.Router();

// @desc    Report found item
// @route   POST /api/found/report
// @access  Private
router.post('/report', [
  protect,
  body('item_name').trim().isLength({ min: 3, max: 100 }).withMessage('Item name is required'),
  body('type').optional().isIn(['Electronics', 'Clothing', 'Accessories', 'Books', 'Sports Equipment', 'Personal Items', 'Other']),
  body('category').isIn([
    'Electronics', 'Clothing', 'Accessories', 'Books',
    'Sports Equipment', 'Personal Items', 'Other'
  ]),
  body('description').trim().isLength({ min: 10, max: 1000 }),
  body('location_found').trim().isLength({ min: 3, max: 200 }),
  body('date_found').optional().isISO8601(),
  body('verification_text').trim().isLength({ min: 3, max: 200 }).withMessage('Verification text is required')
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

    const {
      item_name,
      type,
      category,
      description,
      date_found,
      location_found,
      image_url,
      verification_text
    } = req.body;

    // Create found item
    const item = await Item.create({
      title: item_name,
      category: category || type,
      description,
      type: 'found',
      dateFound: date_found || new Date(),
      location: {
        name: location_found
      },
      images: image_url ? [{ url: image_url, isPrimary: true }] : [],
      reporter: req.user.id,
      status: 'active',
      // Store verification text in a way that can be used for claim verification
      verification: {
        uniqueFeature1: verification_text // Store as unique feature for verification
      }
    });

    await item.populate('reporter', 'firstName lastName email studentId');

    // Award 5 community points for reporting found item
    const user = await User.findById(req.user.id);
    await user.addPoints(5, `Reported found item: ${item_name}`);
    await User.findByIdAndUpdate(req.user.id, {
      $inc: { itemsReported: 1 },
      lastActivityDate: new Date()
    });

    // Trigger notification to all users
    if (req.io) {
      await notifyFoundItemReported(item, req.io);
    }

    res.status(201).json({
      success: true,
      message: 'Found item reported successfully. You earned 5 points!',
      data: {
        itemId: item._id,
        item: item,
        pointsAwarded: 5
      }
    });
  } catch (error) {
    console.error('Report found item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Claim found item with verification
// @route   POST /api/found/claim
// @access  Private
router.post('/claim', [
  protect,
  body('itemId').notEmpty().withMessage('Item ID is required'),
  body('verification_text').trim().isLength({ min: 3, max: 200 }).withMessage('Verification text is required')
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

    const { itemId, verification_text } = req.body;
    const userId = req.user.id;

    // Find the found item
    const item = await Item.findOne({
      _id: itemId,
      type: 'found',
      status: 'active'
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Found item not found or already claimed'
      });
    }

    if (item.claimedBy) {
      return res.status(400).json({
        success: false,
        message: 'Item already claimed'
      });
    }

    if (item.reporter.toString() === userId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot claim your own item'
      });
    }

    // Perform AI text similarity analysis
    // Using sentence-transformers approach (simplified with string similarity for now)
    // In production, you would use actual sentence-transformers or MiniLM embeddings
    const stringSimilarity = require('string-similarity');
    
    const originalText = item.verification?.uniqueFeature1 || '';
    const providedText = verification_text;

    // Calculate similarity
    const similarity = stringSimilarity.compareTwoStrings(
      originalText.toLowerCase().trim(),
      providedText.toLowerCase().trim()
    );

    const SIMILARITY_THRESHOLD = 0.80; // 80% threshold

    if (similarity >= SIMILARITY_THRESHOLD) {
      // Claim successful
      item.claimedBy = userId;
      item.claimedAt = new Date();
      item.status = 'matched';
      await item.save();

      // Award finder +10 points
      const finder = await User.findById(item.reporter);
      if (finder) {
        await finder.addPoints(10, `Item "${item.title}" was successfully claimed`);
      }

      // Award claimer +5 points
      const claimer = await User.findById(userId);
      if (claimer) {
        await claimer.addPoints(5, `Successfully claimed item: ${item.title}`);
        await User.findByIdAndUpdate(userId, { $inc: { itemsReturned: 1 } });
      }

      // Emit notification
      if (req.io) {
        req.io.emit('claim_success', {
          itemId: item._id,
          itemTitle: item.title,
          claimerId: userId,
          reporterId: item.reporter
        });
      }

      res.json({
        success: true,
        verified: true,
        similarity: Math.round(similarity * 100),
        message: 'Claim successful! Item has been marked as claimed.',
        data: {
          item: item,
          pointsAwarded: {
            claimer: 5,
            finder: 10
          }
        }
      });
    } else {
      // Verification failed
      res.status(400).json({
        success: false,
        verified: false,
        similarity: Math.round(similarity * 100),
        message: `Verification failed. Similarity: ${Math.round(similarity * 100)}%. Please check your verification text and try again.`
      });
    }
  } catch (error) {
    console.error('Claim verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during verification'
    });
  }
});

// @desc    Get found items
// @route   GET /api/found
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      category,
      location,
      limit = 50,
      skip = 0,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = {
      type: 'found',
      status: 'active'
    };

    if (category) query.category = category;
    if (location) query['location.name'] = { $regex: location, $options: 'i' };

    const items = await Item.find(query)
      .populate('reporter', 'firstName lastName email studentId')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Item.countDocuments(query);

    res.json({
      success: true,
      count: items.length,
      total,
      data: items
    });
  } catch (error) {
    console.error('Get found items error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get found item by ID
// @route   GET /api/found/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const item = await Item.findOne({
      _id: req.params.id,
      type: 'found'
    }).populate('reporter', 'firstName lastName email studentId department');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Found item not found'
      });
    }

    await Item.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });

    res.json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error('Get found item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;

