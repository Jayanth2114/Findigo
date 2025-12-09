const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Storage configuration for images
const imageStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'lost-and-found/items',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 800, height: 800, crop: 'limit', quality: 'auto' }
    ]
  }
});

// Storage configuration for videos
const videoStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'lost-and-found/videos',
    resource_type: 'video',
    allowed_formats: ['mp4', 'mov', 'avi', 'webm'],
    transformation: [
      { quality: 'auto', fetch_format: 'auto' }
    ]
  }
});

// Multer upload instances
const uploadImage = multer({ storage: imageStorage });
const uploadVideo = multer({ storage: videoStorage });

/**
 * Upload item image
 * @param {Buffer} fileBuffer - Image file buffer
 * @param {String} folder - Optional folder path
 * @returns {Promise<Object>} Upload result with url and publicId
 */
const uploadItemImage = async (fileBuffer, folder = 'items') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `lost-and-found/${folder}`,
        resource_type: 'image',
        transformation: [
          { width: 800, height: 800, crop: 'limit', quality: 'auto' }
        ]
      },
      (error, result) => {
        if (error) reject(error);
        else resolve({
          url: result.secure_url,
          publicId: result.public_id
        });
      }
    );
    uploadStream.end(fileBuffer);
  });
};

/**
 * Upload CCTV video
 * @param {Buffer} fileBuffer - Video file buffer
 * @returns {Promise<Object>} Upload result with url and publicId
 */
const uploadCCTVVideo = async (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'lost-and-found/videos',
        resource_type: 'video',
        transformation: [
          { quality: 'auto', fetch_format: 'auto' }
        ]
      },
      (error, result) => {
        if (error) reject(error);
        else resolve({
          url: result.secure_url,
          publicId: result.public_id,
          duration: result.duration,
          format: result.format
        });
      }
    );
    uploadStream.end(fileBuffer);
  });
};

/**
 * Upload AI detection screenshot
 * @param {Buffer} fileBuffer - Image file buffer
 * @param {String} detectionId - Detection ID for folder organization
 * @returns {Promise<Object>} Upload result
 */
const uploadAIScreenshot = async (fileBuffer, detectionId) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `lost-and-found/ai-detections/${detectionId}`,
        resource_type: 'image',
        transformation: [
          { width: 1920, height: 1080, crop: 'limit', quality: 'auto' }
        ]
      },
      (error, result) => {
        if (error) reject(error);
        else resolve({
          url: result.secure_url,
          publicId: result.public_id
        });
      }
    );
    uploadStream.end(fileBuffer);
  });
};

/**
 * Delete file from Cloudinary
 * @param {String} publicId - Public ID of the file
 * @param {String} resourceType - 'image' or 'video'
 * @returns {Promise<Object>} Deletion result
 */
const deleteFile = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType
    });
    return result;
  } catch (error) {
    console.error('Error deleting file:', error);
    throw error;
  }
};

/**
 * Get file URL from public ID
 * @param {String} publicId - Public ID
 * @param {Object} options - Transformation options
 * @returns {String} File URL
 */
const getFileUrl = (publicId, options = {}) => {
  return cloudinary.url(publicId, options);
};

module.exports = {
  cloudinary,
  uploadImage,
  uploadVideo,
  uploadItemImage,
  uploadCCTVVideo,
  uploadAIScreenshot,
  deleteFile,
  getFileUrl
};

