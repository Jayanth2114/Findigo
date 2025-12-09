# Complete Setup Guide

## 🎉 Project Rebuilt from Scratch!

All files have been deleted and recreated with the following features:

## ✅ Features Implemented

### 1. Points System
- **0 points** on registration/login (not random)
- **50 points** for reporting items (lost or found)
- **100 points** when your reported item is successfully claimed

### 2. Verification System
- Lost items include verification section with:
  - Where the item was found/lost
  - Unique Feature 1 (required)
  - Unique Feature 2 (optional)
  - Unique Feature 3 (optional)

### 3. Claim Verification
- Text matching system using string similarity
- 6 attempts maximum per user per item
- Match percentage calculated from verification answers
- 75% threshold for successful verification
- After 6 failed attempts, user must contact reporter directly

### 4. AI CCTV Detection System
- Complete YOLOv8 detector training
- ByteTrack multi-object tracking
- ResNet50 ReID model with Triplet Loss
- Full video inference pipeline
- Accuracy boosting techniques
- Threshold calibration

## 📁 Project Structure

```
AI-based-Project/
├── backend/                    # Node.js/Express API
│   ├── models/               # MongoDB models
│   ├── routes/               # API routes
│   ├── middleware/           # Auth, error handling
│   └── server.js            # Main server
│
├── frontend/                  # React application
│   ├── src/
│   │   ├── pages/           # React pages
│   │   ├── contexts/         # Auth context
│   │   └── services/         # API service
│   └── public/
│
└── lost-object-detection/     # AI detection system
    ├── detector/             # YOLOv8 detector
    ├── reid/                 # ReID model
    ├── inference/            # Inference pipeline
    └── datasets/            # Training datasets
```

## 🚀 Quick Start

### Backend Setup

```bash
cd backend
npm install
# Create .env file (copy from .env.example)
# Set MONGODB_URI, JWT_SECRET, etc.
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

### AI Detection System Setup

```bash
cd lost-object-detection
pip install -r requirements.txt

# Train detector
cd detector
python train.py

# Train ReID model
cd ../reid
python train_reid.py

# Run inference
cd ../inference
python infer_video.py --video video.mp4 --query query.jpg
```

## 🔑 Key Files

### Backend
- `backend/models/User.js` - User model with points system
- `backend/models/Item.js` - Item model with verification fields
- `backend/routes/items.js` - Item routes (awards 50 points on report)
- `backend/routes/claims.js` - Claim verification with text matching
- `backend/routes/auth.js` - Auth routes (ensures 0 points on login)

### Frontend
- `frontend/src/pages/ReportLost.js` - Report Lost with verification section
- `frontend/src/pages/ReportFound.js` - Browse found items
- `frontend/src/contexts/AuthContext.js` - Authentication context

### AI System
- `lost-object-detection/detector/train.py` - YOLOv8 training
- `lost-object-detection/reid/train_reid.py` - ReID training
- `lost-object-detection/inference/infer_video.py` - Main inference
- `lost-object-detection/inference/utils.py` - Accuracy boosting utilities

## 📝 Environment Variables

Create `backend/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_secret_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:3000
```

## 🎯 Usage Flow

1. **User Registration/Login**: Starts with 0 points
2. **Report Lost Item**: 
   - Fill verification section (where found, unique features)
   - Earns 50 points
3. **Report Found Item**: 
   - Earns 50 points
   - Broadcasts to all users via Socket.io
4. **Claim Item**:
   - User attempts verification (max 6 attempts)
   - Text matching calculates similarity
   - If verified: Reporter gets 100 points, Claimer gets 50 points

## 🔧 Next Steps

1. Install dependencies for backend and frontend
2. Set up MongoDB database
3. Configure Cloudinary (optional, for image uploads)
4. Train AI models (if using CCTV detection)
5. Start both servers and test!

## 📚 Documentation

- [Backend API](backend/README.md) - Coming soon
- [AI Detection System](lost-object-detection/README.md) - Complete guide
- [Frontend Guide](frontend/README.md) - Coming soon

## ⚠️ Important Notes

- Points system: Users always start at 0, not random
- Verification: Only for lost items
- Claims: 6 attempts max, then direct contact required
- AI System: Requires GPU for training and inference

## 🐛 Troubleshooting

### Backend won't start
- Check MongoDB connection
- Verify .env file exists
- Check port 5000 is available

### Frontend won't start
- Check Node.js version (v16+)
- Clear node_modules and reinstall
- Check port 3000 is available

### AI System errors
- Install CUDA for GPU support
- Check dataset paths
- Verify model files exist

---

**Project rebuilt successfully!** 🎉




