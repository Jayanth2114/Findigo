const express = require('express');
const { body, validationResult } = require('express-validator');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { protect, sendTokenResponse, createRateLimit } = require('../middleware/auth');

const router = express.Router();

const authLimiter = createRateLimit(
  15 * 60 * 1000,
  5,
  'Too many authentication attempts, please try again later'
);

// Initialize Google OAuth client
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Verify Google token and get user info
 */
const verifyGoogleToken = async (token) => {
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    return ticket.getPayload();
  } catch (error) {
    throw new Error('Invalid Google token');
  }
};

// @desc    Google OAuth Login
// @route   POST /api/auth/google
// @access  Public
router.post('/google', [
  authLimiter,
  body('token').notEmpty().withMessage('Google token is required')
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

    const { token } = req.body;

    // Verify Google token
    const googleUser = await verifyGoogleToken(token);

    // Check if user exists
    let user = await User.findOne({ 
      $or: [
        { email: googleUser.email },
        { googleAuthId: googleUser.sub }
      ]
    });

    if (user) {
      // Update Google auth ID if not set
      if (!user.googleAuthId) {
        user.googleAuthId = googleUser.sub;
        user.profilePicture = googleUser.picture || user.profilePicture;
        await user.save();
      }
    } else {
      // Create new user
      const nameParts = googleUser.name.split(' ');
      const firstName = nameParts[0] || googleUser.given_name || 'User';
      const lastName = nameParts.slice(1).join(' ') || googleUser.family_name || '';

      user = await User.create({
        firstName,
        lastName,
        email: googleUser.email,
        googleAuthId: googleUser.sub,
        profilePicture: googleUser.picture,
        password: Math.random().toString(36).slice(-12), // Random password (won't be used)
        studentId: `GOOGLE_${googleUser.sub.slice(0, 10)}`, // Generate unique ID
        department: 'Other',
        year: 'Graduate',
        points: 0,
        isVerified: true
      });
    }

    user.lastLogin = new Date();
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error('Google OAuth error:', error);
    res.status(401).json({
      success: false,
      message: error.message || 'Google authentication failed'
    });
  }
});

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', [
  authLimiter,
  body('firstName').trim().isLength({ min: 2, max: 50 }),
  body('lastName').trim().isLength({ min: 2, max: 50 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('studentId').trim().isLength({ min: 5, max: 20 }),
  body('department').isIn([
    'Computer Science', 'Electronics & Communication', 'Mechanical Engineering',
    'Civil Engineering', 'Electrical Engineering', 'Information Technology',
    'Aerospace Engineering', 'Chemical Engineering', 'Other'
  ]),
  body('year').isIn(['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'])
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

    const { firstName, lastName, email, password, studentId, department, year, phone } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ $or: [{ email }, { studentId }] });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: existingUser.email === email ? 'Email already registered' : 'Student ID already registered'
      });
    }

    // Create user with 0 points
    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      studentId,
      department,
      year,
      phone,
      points: 0  // Always start with 0 points
    });

    sendTokenResponse(user, 201, res);
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration'
    });
  }
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', [
  authLimiter,
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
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

    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deactivated'
      });
    }

    // Ensure points are 0 if somehow null/undefined (shouldn't happen, but safety check)
    if (user.points === null || user.points === undefined) {
      user.points = 0;
      await user.save();
    }

    user.lastLogin = new Date();
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
});

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({
      success: true,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        studentId: user.studentId,
        department: user.department,
        year: user.year,
        phone: user.phone,
        points: user.points,
        rank: user.rank,
        itemsReported: user.itemsReported,
        itemsReturned: user.itemsReturned,
        profilePicture: user.profilePicture,
        googleAuthId: user.googleAuthId
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
