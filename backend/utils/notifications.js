const Notification = require('../models/Notification');
const User = require('../models/User');
const nodemailer = require('nodemailer');

// Email transporter configuration
const createTransporter = () => {
  if (process.env.EMAIL_SERVICE && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    return nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  return null;
};

const transporter = createTransporter();

/**
 * Create and send notification to a user
 * @param {String} userId - User ID
 * @param {String} type - Notification type
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {Object} data - Additional data
 * @param {String} priority - Priority level
 */
const createNotification = async (userId, type, title, message, data = {}, priority = 'medium') => {
  try {
    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      data,
      priority
    });

    // Emit real-time notification via Socket.IO if available
    // This will be handled by the route handlers that have access to req.io

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

/**
 * Send notification to all users
 * @param {String} type - Notification type
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {Object} data - Additional data
 * @param {Function} io - Socket.IO instance
 */
const notifyAllUsers = async (type, title, message, data = {}, io = null) => {
  try {
    const users = await User.find({ isActive: true }).select('_id');
    const userIds = users.map(u => u._id);

    // Create notifications for all users
    const notifications = await Promise.all(
      userIds.map(userId => 
        Notification.create({
          user: userId,
          type,
          title,
          message,
          data,
          priority: 'high'
        })
      )
    );

    // Emit Socket.IO event if available
    if (io) {
      io.emit('notification', {
        type,
        title,
        message,
        data,
        timestamp: new Date()
      });
    }

    return notifications;
  } catch (error) {
    console.error('Error notifying all users:', error);
    throw error;
  }
};

/**
 * Send email notification
 * @param {String} email - Recipient email
 * @param {String} subject - Email subject
 * @param {String} html - Email HTML content
 */
const sendEmail = async (email, subject, html) => {
  if (!transporter) {
    console.warn('Email transporter not configured. Skipping email send.');
    return null;
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: email,
      subject,
      html
    });
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

/**
 * Notify user about lost item reported
 */
const notifyLostItemReported = async (item, io = null) => {
  const message = `A new lost item has been reported: ${item.title}`;
  return await notifyAllUsers(
    'lost_item_reported',
    'New Lost Item Reported',
    message,
    { itemId: item._id, itemTitle: item.title, category: item.category },
    io
  );
};

/**
 * Notify user about found item reported
 */
const notifyFoundItemReported = async (item, io = null) => {
  const message = `A new item has been found: ${item.title}`;
  return await notifyAllUsers(
    'found_item_reported',
    'New Found Item',
    message,
    { itemId: item._id, itemTitle: item.title, category: item.category, location: item.location?.name },
    io
  );
};

/**
 * Notify user about successful claim
 */
const notifyClaimSuccess = async (claimerId, reporterId, item, io = null) => {
  // Notify claimer
  await createNotification(
    claimerId,
    'claim_success',
    'Item Claimed Successfully!',
    `You have successfully claimed: ${item.title}. You earned 5 points!`,
    { itemId: item._id, itemTitle: item.title, pointsAwarded: 5 }
  );

  // Notify reporter
  await createNotification(
    reporterId,
    'item_matched',
    'Your Item Was Claimed!',
    `Your lost item "${item.title}" has been successfully claimed. You earned 10 points!`,
    { itemId: item._id, itemTitle: item.title, pointsAwarded: 10 }
  );

  if (io) {
    io.to(claimerId.toString()).emit('notification', {
      type: 'claim_success',
      title: 'Item Claimed Successfully!',
      message: `You have successfully claimed: ${item.title}`,
      data: { itemId: item._id }
    });
  }
};

/**
 * Notify user about AI detection completion
 */
const notifyAIDetectionComplete = async (userId, detection, io = null) => {
  const message = detection.results.detected
    ? `AI detection completed: Item detected with ${Math.round(detection.results.confidence * 100)}% confidence`
    : 'AI detection completed: No matching item detected';

  await createNotification(
    userId,
    'ai_detection_complete',
    'AI Detection Complete',
    message,
    { detectionId: detection._id, detected: detection.results.detected }
  );

  if (io) {
    io.to(userId.toString()).emit('notification', {
      type: 'ai_detection_complete',
      title: 'AI Detection Complete',
      message,
      data: { detectionId: detection._id }
    });
  }
};

module.exports = {
  createNotification,
  notifyAllUsers,
  sendEmail,
  notifyLostItemReported,
  notifyFoundItemReported,
  notifyClaimSuccess,
  notifyAIDetectionComplete
};

