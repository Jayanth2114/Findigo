const express = require('express');
const { body, validationResult } = require('express-validator');
const Item = require('../models/Item');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { notifyLostItemReported } = require('../utils/notifications');

const router = express.Router();

// @desc    Report lost item
// @route   POST /api/lost/report
// @access  Private
router.post('/report', [
  protect,
  body('item_name').trim().isLength({ min: 3, max: 100 }).withMessage('Item name is required'),
  body('category').isIn([
    'Electronics', 'Clothing', 'Accessories', 'Books',
    'Sports Equipment', 'Personal Items', 'Other'
  ]),
  body('description').trim().isLength({ min: 10, max: 1000 }),
  body('location_lost').trim().isLength({ min: 3, max: 200 }),
  body('date_lost').optional().isISO8601()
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
      category,
      description,
      date_lost,
      location_lost,
      image_url,
      verification
    } = req.body;

    // Generate unique item ID (MongoDB will generate _id)
    const item = await Item.create({
      title: item_name,
      category,
      description,
      type: 'lost',
      dateLost: date_lost || new Date(),
      location: {
        name: location_lost
      },
      images: image_url ? [{ url: image_url, isPrimary: true }] : [],
      reporter: req.user.id,
      verification: verification || {},
      status: 'active'
    });

    await item.populate('reporter', 'firstName lastName email studentId');

    // Award 50 points for reporting lost item
    const user = await User.findById(req.user.id);
    await user.addPoints(50, `Reported lost item: ${item_name}`);
    await User.findByIdAndUpdate(req.user.id, {
      $inc: { itemsReported: 1 },
      lastActivityDate: new Date()
    });

    // Trigger notification to all users
    if (req.io) {
      await notifyLostItemReported(item, req.io);
    }

    res.status(201).json({
      success: true,
      message: 'Lost item reported successfully',
      data: {
        itemId: item._id,
        item: item
      }
    });
  } catch (error) {
    console.error('Report lost item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Search lost items
// @route   GET /api/lost/search
// @access  Public
router.get('/search', async (req, res) => {
  try {
    const {
      keyword,
      category,
      location,
      limit = 50,
      skip = 0,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = {
      type: 'lost',
      status: 'active'
    };

    // Keyword search (title, description)
    if (keyword) {
      query.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } }
      ];
    }

    // Category filter
    if (category) {
      query.category = category;
    }

    // Location filter
    if (location) {
      query['location.name'] = { $regex: location, $options: 'i' };
    }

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
    console.error('Search lost items error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get lost item by ID
// @route   GET /api/lost/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const item = await Item.findOne({
      _id: req.params.id,
      type: 'lost'
    }).populate('reporter', 'firstName lastName email studentId department');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Lost item not found'
      });
    }

    await Item.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });

    res.json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error('Get lost item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;

