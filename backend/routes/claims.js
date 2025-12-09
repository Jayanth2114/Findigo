const express = require('express');
const { body, validationResult } = require('express-validator');
const Item = require('../models/Item');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const stringSimilarity = require('string-similarity');

const router = express.Router();

// Calculate text similarity
function calculateTextSimilarity(text1, text2) {
  if (!text1 || !text2) return 0;
  const normalized1 = text1.toLowerCase().trim();
  const normalized2 = text2.toLowerCase().trim();
  if (normalized1 === normalized2) return 1.0;
  const similarity = stringSimilarity.compareTwoStrings(normalized1, normalized2);
  if (normalized1.includes(normalized2) || normalized2.includes(normalized1)) {
    return Math.max(similarity, 0.7);
  }
  const words1 = normalized1.split(/\s+/);
  const words2 = normalized2.split(/\s+/);
  const commonWords = words1.filter(w => words2.includes(w));
  const wordMatch = commonWords.length / Math.max(words1.length, words2.length);
  return Math.max(similarity, wordMatch * 0.8);
}

// @desc    Verify claim for a lost item
// @route   POST /api/claims/verify/:itemId
// @access  Private
router.post('/verify/:itemId', [
  protect,
  body('whereFound').trim().isLength({ min: 3, max: 200 }),
  body('uniqueFeature1').trim().isLength({ min: 3, max: 200 }),
  body('uniqueFeature2').optional().trim().isLength({ min: 3, max: 200 }),
  body('uniqueFeature3').optional().trim().isLength({ min: 3, max: 200 })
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

    const { itemId } = req.params;
    const { whereFound, uniqueFeature1, uniqueFeature2, uniqueFeature3 } = req.body;
    const userId = req.user.id;

    const item = await Item.findById(itemId);
    if (!item || item.type !== 'lost') {
      return res.status(404).json({
        success: false,
        message: 'Lost item not found'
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

    const claimKey = userId.toString();
    let claimData = item.claimAttempts.get(claimKey) || {
      attempts: 0,
      lastAttempt: null,
      verified: false
    };

    if (claimData.attempts >= 6) {
      return res.status(429).json({
        success: false,
        message: 'Maximum verification attempts (6) exceeded. Please contact the reporter directly.',
        contactInfo: item.contactInfo,
        reporter: await User.findById(item.reporter).select('firstName lastName email phone')
      });
    }

    if (claimData.verified) {
      return res.status(400).json({
        success: false,
        message: 'You have already successfully verified this claim'
      });
    }

    if (!item.verification || !item.verification.whereFound || !item.verification.uniqueFeature1) {
      return res.status(400).json({
        success: false,
        message: 'This item does not have verification information set up'
      });
    }

    // Calculate similarity scores
    const whereFoundScore = calculateTextSimilarity(whereFound, item.verification.whereFound);
    const feature1Score = calculateTextSimilarity(uniqueFeature1, item.verification.uniqueFeature1);
    const feature2Score = uniqueFeature2 && item.verification.uniqueFeature2
      ? calculateTextSimilarity(uniqueFeature2, item.verification.uniqueFeature2) : 0;
    const feature3Score = uniqueFeature3 && item.verification.uniqueFeature3
      ? calculateTextSimilarity(uniqueFeature3, item.verification.uniqueFeature3) : 0;

    // Calculate overall match percentage
    const totalFeatures = 1 + (uniqueFeature2 ? 1 : 0) + (uniqueFeature3 ? 1 : 0);
    let weights;
    if (totalFeatures === 1) weights = [0.3, 0.7];
    else if (totalFeatures === 2) weights = [0.3, 0.5, 0.2];
    else weights = [0.3, 0.4, 0.2, 0.1];

    const matchPercentage = 
      whereFoundScore * weights[0] +
      feature1Score * weights[1] +
      (totalFeatures >= 2 ? feature2Score * weights[2] : 0) +
      (totalFeatures >= 3 ? feature3Score * weights[3] : 0);

    claimData.attempts += 1;
    claimData.lastAttempt = new Date();

    const VERIFICATION_THRESHOLD = 0.75;
    const isVerified = matchPercentage >= VERIFICATION_THRESHOLD;

    if (isVerified) {
      claimData.verified = true;
      item.claimedBy = userId;
      item.claimedAt = new Date();
      item.status = 'matched';
      
      // Award 100 points to reporter
      const reporter = await User.findById(item.reporter);
      if (reporter) {
        await reporter.addPoints(100, `Item "${item.title}" was successfully claimed`);
      }
      
      // Award 50 points to claimer
      const claimer = await User.findById(userId);
      if (claimer) {
        await claimer.addPoints(50, `Successfully claimed item: ${item.title}`);
        await User.findByIdAndUpdate(userId, { $inc: { itemsReturned: 1 } });
      }
    }

    item.claimAttempts.set(claimKey, claimData);
    await item.save();

    res.json({
      success: true,
      verified: isVerified,
      matchPercentage: Math.round(matchPercentage * 100),
      attemptsRemaining: 6 - claimData.attempts,
      scores: {
        whereFound: Math.round(whereFoundScore * 100),
        uniqueFeature1: Math.round(feature1Score * 100),
        uniqueFeature2: uniqueFeature2 ? Math.round(feature2Score * 100) : null,
        uniqueFeature3: uniqueFeature3 ? Math.round(feature3Score * 100) : null
      },
      message: isVerified
        ? 'Verification successful! The item has been marked as claimed.'
        : `Verification failed. Match percentage: ${Math.round(matchPercentage * 100)}%. ${claimData.attempts < 6 ? `You have ${6 - claimData.attempts} attempts remaining.` : 'Please contact the reporter directly.'}`
    });
  } catch (error) {
    console.error('Claim verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during verification'
    });
  }
});

// @desc    Get claim status
// @route   GET /api/claims/status/:itemId
// @access  Private
router.get('/status/:itemId', protect, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    const claimKey = req.user.id.toString();
    const claimData = item.claimAttempts.get(claimKey);

    res.json({
      success: true,
      data: {
        attempts: claimData?.attempts || 0,
        attemptsRemaining: 6 - (claimData?.attempts || 0),
        verified: claimData?.verified || false,
        lastAttempt: claimData?.lastAttempt || null,
        claimed: !!item.claimedBy
      }
    });
  } catch (error) {
    console.error('Get claim status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
