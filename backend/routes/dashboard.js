const express = require('express');
const User = require('../models/User');
const Item = require('../models/Item');
const Notification = require('../models/Notification');
const ChatHistory = require('../models/ChatHistory');
const AIDetection = require('../models/AIDetection');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Get user dashboard data
// @route   GET /api/dashboard/user
// @access  Private
router.get('/user', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user profile
    const user = await User.findById(userId).select('-password');

    // Get user's items
    const itemsReported = await Item.countDocuments({ reporter: userId });
    const itemsClaimed = await Item.countDocuments({ claimedBy: userId });
    const lostItems = await Item.find({ reporter: userId, type: 'lost' })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('title category status createdAt');
    const foundItems = await Item.find({ reporter: userId, type: 'found' })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('title category status createdAt');

    // Get AI usage history
    const aiDetections = await AIDetection.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('status results.detected createdAt');

    // Get chat history summary
    const chatSessions = await ChatHistory.countDocuments({ user: userId, isActive: true });
    const recentChats = await ChatHistory.find({ user: userId, isActive: true })
      .sort({ updatedAt: -1 })
      .limit(5)
      .select('sessionId messages createdAt');

    // Get unread notifications count
    const unreadNotifications = await Notification.countDocuments({
      user: userId,
      read: false
    });

    // Get recent notifications
    const recentNotifications = await Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('type title message read createdAt');

    res.json({
      success: true,
      data: {
        profile: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          studentId: user.studentId,
          department: user.department,
          year: user.year,
          profilePicture: user.profilePicture,
          points: user.points,
          rank: user.rank,
          itemsReported: user.itemsReported,
          itemsReturned: user.itemsReturned,
          currentStreak: user.currentStreak,
          longestStreak: user.longestStreak
        },
        stats: {
          totalPoints: user.points,
          itemsReported: itemsReported,
          itemsClaimed: itemsClaimed,
          aiDetectionsCount: await AIDetection.countDocuments({ user: userId }),
          chatSessions: chatSessions,
          unreadNotifications: unreadNotifications
        },
        recentActivity: {
          lostItems: lostItems,
          foundItems: foundItems,
          aiDetections: aiDetections,
          recentChats: recentChats,
          notifications: recentNotifications
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get leaderboard
// @route   GET /api/dashboard/leaderboard
// @access  Public
router.get('/leaderboard', async (req, res) => {
  try {
    const { limit = 50, sortBy = 'points' } = req.query;

    const sortField = sortBy === 'itemsReported' ? 'itemsReported' : 
                     sortBy === 'itemsReturned' ? 'itemsReturned' : 'points';

    const users = await User.find({ isActive: true })
      .select('firstName lastName email studentId department points itemsReported itemsReturned rank profilePicture')
      .sort({ [sortField]: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: users.length,
      data: users.map((user, index) => ({
        rank: index + 1,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          studentId: user.studentId,
          department: user.department,
          profilePicture: user.profilePicture,
          points: user.points,
          itemsReported: user.itemsReported,
          itemsReturned: user.itemsReturned
        }
      }))
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get user notifications
// @route   GET /api/dashboard/notifications
// @access  Private
router.get('/notifications', protect, async (req, res) => {
  try {
    const { limit = 50, unreadOnly = false } = req.query;
    const userId = req.user.id;

    const query = { user: userId };
    if (unreadOnly === 'true') {
      query.read = false;
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Mark notification as read
// @route   PUT /api/dashboard/notifications/:id/read
// @access  Private
router.put('/notifications/:id/read', protect, async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    await notification.markAsRead();

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Mark all notifications as read
// @route   PUT /api/dashboard/notifications/read-all
// @access  Private
router.put('/notifications/read-all', protect, async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, read: false },
      { read: true, readAt: new Date() }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;

