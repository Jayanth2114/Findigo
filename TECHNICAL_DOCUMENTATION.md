# Technical Documentation
## AI-Powered Lost and Found System

---

## 🔧 Technical Specifications

### System Requirements

#### Development Environment
- **OS**: Windows 10/11, macOS, Linux
- **Node.js**: v16.0.0 or higher
- **Python**: v3.8 or higher
- **Package Managers**: npm 8+, pip 21+
- **Git**: v2.30 or higher

#### Production Environment
- **Hosting**: Cloud-based (AWS, Google Cloud, Azure)
- **Database**: MongoDB Atlas (M10+ cluster)
- **CDN**: Cloudinary, Firebase hosting
- **GPU**: NVIDIA GTX 1060 (6GB) minimum for AI service

---

## 📚 API Documentation

### Base URLs
```
Frontend:  http://localhost:8080
Backend:   http://localhost:5000/api
AI Service: http://localhost:5001/api
```

### Authentication

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response: 200 OK
{
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "name": "John Doe",
    "points": 150
  }
}
```

#### Google OAuth Login
```http
POST /api/auth/google
Content-Type: application/json

{
  "idToken": "google_id_token"
}

Response: 200 OK
{
  "token": "jwt_token_here",
  "user": {...}
}
```

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "securepassword",
  "name": "Jane Doe"
}

Response: 201 Created
{
  "message": "User registered successfully",
  "token": "jwt_token_here",
  "user": {...}
}
```

### Items API

#### Get All Items (Firestore)
```javascript
// Frontend: Real-time listener
import { collection, query, where, onSnapshot } from 'firebase/firestore';

const q = query(
  collection(db, "items"),
  where("type", "==", "lost"),
  orderBy("createdAt", "desc")
);

onSnapshot(q, (snapshot) => {
  const items = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
});
```

#### Create Lost Item
```http
POST /api/items/lost
Authorization: Bearer <jwt_token>
Content-Type: multipart/form-data

{
  "title": "iPhone 14 Pro",
  "description": "Black iPhone with cracked screen",
  "category": "Electronics",
  "location": "Central Library",
  "dateLost": "2024-12-01",
  "images": [File, File],
  "verification": {
    "whereFound": "",
    "uniqueFeature1": "",
    "uniqueFeature2": "",
    "uniqueFeature3": ""
  }
}

Response: 201 Created
{
  "message": "Item reported successfully (+5 points)",
  "itemId": "item_id_here",
  "points": 5
}
```

#### Create Found Item
```http
POST /api/items/found
Authorization: Bearer <jwt_token>
Content-Type: multipart/form-data

{
  "title": "Blue Backpack",
  "description": "Nike backpack with laptop compartment",
  "category": "Accessories",
  "location": "Main Campus Center",
  "dateFound": "2024-12-02",
  "images": [File]
}

Response: 201 Created
{
  "message": "Found item reported (+10 points)",
  "itemId": "item_id_here"
}
```

#### Claim Item
```http
POST /api/items/:itemId/claim
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "whereFound": "Main library 2nd floor",
  "uniqueFeature1": "Has a small scratch on the back",
  "uniqueFeature2": "Contains initials 'JD'",
  "uniqueFeature3": "Red phone case"
}

Response: 200 OK (if verified)
{
  "message": "Claim verified successfully",
  "matched": true,
  "itemId": "item_id"
}

Response: 400 Bad Request (if failed)
{
  "message": "Verification failed. Attempts remaining: 4/6",
  "matched": false,
  "attemptsRemaining": 4
}
```

### AI Detection API

#### Detect Objects in Video
```http
POST /api/detection/detect
Authorization: Bearer <jwt_token>
Content-Type: multipart/form-data

{
  "video": File (CCTV footage),
  "queryImage": File (lost item image),
  "threshold": 0.78 (optional),
  "visualize": true (optional)
}

Response: 200 OK
{
  "status": "success",
  "matches": [
    {
      "frame_number": 1234,
      "track_id": 42,
      "bbox": [100, 200, 300, 400],
      "similarity_score": 0.856,
      "confidence": 85.6
    }
  ],
  "total_matches": 5,
  "output_video": "url_to_annotated_video",
  "processing_time": "45.2s"
}
```

### User API

#### Get User Profile
```http
GET /api/users/profile
Authorization: Bearer <jwt_token>

Response: 200 OK
{
  "id": "user_id",
  "email": "user@example.com",
  "name": "John Doe",
  "points": 250,
  "itemsReported": 5,
  "itemsClaimed": 2,
  "createdAt": "2024-11-01T10:00:00Z"
}
```

#### Update Points
```http
PATCH /api/users/points
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "action": "increment",
  "amount": 50
}

Response: 200 OK
{
  "message": "Points updated",
  "newPoints": 300
}
```

---

## 🗄️ Database Design

### MongoDB Collections (Backend)

#### users
```javascript
{
  _id: ObjectId("507f1f77bcf86cd799439011"),
  email: "user@example.com",
  password: "$2b$10$hashed_password_here",
  googleId: "google_oauth_id" (optional),
  name: "John Doe",
  profilePicture: "https://cloudinary.com/...",
  points: 150,
  itemsReported: 3,
  itemsClaimed: 1,
  createdAt: ISODate("2024-11-01T10:00:00Z"),
  lastLogin: ISODate("2024-12-03T08:30:00Z"),
  role: "user", // or "admin"
  isVerified: true
}

Indexes:
- email: unique
- googleId: unique (sparse)
- points: -1 (descending for leaderboard)
```

### Firebase Firestore Collections

#### items
```javascript
{
  id: "auto_generated_id",
  
  // Basic Info
  title: "iPhone 14 Pro",
  description: "Black iPhone with cracked screen protector...",
  category: "Electronics",
  type: "lost", // or "found"
  status: "lost", // "lost" | "found" | "matched" | "claimed"
  
  // User Info
  userId: "firebase_user_id",
  userEmail: "user@example.com",
  
  // Location
  location: {
    name: "Central Library, Floor 2",
    coordinates: {
      lat: 40.7128,
      lng: -74.0060
    } (optional)
  },
  
  // Images
  images: [
    {
      url: "https://res.cloudinary.com/...",
      isPrimary: true,
      publicId: "cloudinary_public_id"
    },
    {
      url: "https://res.cloudinary.com/...",
      isPrimary: false,
      publicId: "cloudinary_public_id_2"
    }
  ],
  
  // Dates
  dateLost: "2024-12-01" (for lost items),
  dateFound: "2024-12-03" (for found items),
  createdAt: Timestamp,
  updatedAt: Timestamp,
  
  // Verification (for lost items)
  verification: {
    whereFound: "Main entrance desk",
    uniqueFeature1: "Has initials 'JD' engraved",
    uniqueFeature2: "Screen has small crack on top right",
    uniqueFeature3: "Red leather case"
  },
  
  // Claim tracking
  claimAttempts: 0,
  maxAttempts: 6,
  claimedBy: "user_id" (when claimed),
  claimedAt: Timestamp (when claimed),
  
  // AI Detection
  aiDetectionStatus: "pending" | "processing" | "completed",
  aiMatches: [
    {
      videoId: "detection_video_id",
      matchScore: 0.856,
      timestamp: "00:02:15",
      frameNumber: 1234
    }
  ]
}

Indexes:
- type
- status
- userId
- category
- createdAt (descending)
- Composite: (type, status, createdAt)
```

---

## 🔐 Security Implementation

### Password Hashing
```javascript
// bcrypt configuration
const bcrypt = require('bcryptjs');
const saltRounds = 10;

// Hash password
const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);

// Verify password
const isValid = await bcrypt.compare(plainPassword, hashedPassword);
```

### JWT Token Generation
```javascript
const jwt = require('jsonwebtoken');

// Generate token
const token = jwt.sign(
  { userId: user._id, email: user.email },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);

// Verify token
const decoded = jwt.verify(token, process.env.JWT_SECRET);
```

### Firebase Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Items collection
    match /items/{itemId} {
      // Anyone can read items
      allow read: if true;
      
      // Only authenticated users can create
      allow create: if request.auth != null;
      
      // Only owner can update/delete
      allow update, delete: if request.auth != null 
        && request.auth.uid == resource.data.userId;
    }
    
    // Users collection
    match /users/{userId} {
      // Users can only read/write their own data
      allow read, write: if request.auth != null 
        && request.auth.uid == userId;
    }
  }
}
```

### Rate Limiting
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
});

app.use('/api/', limiter);
```

---

## 🤖 AI Detection Pipeline

### YOLOv8 Object Detection
```python
from ultralytics import YOLO

# Load model
model = YOLO('detector/best.pt')

# Detect objects in frame
results = model(frame, conf=0.5)

# Extract detections
detections = []
for result in results:
    boxes = result.boxes
    for box in boxes:
        detections.append({
            'bbox': box.xyxy[0].tolist(),
            'confidence': float(box.conf[0]),
            'class': int(box.cls[0])
        })
```

### ByteTrack Object Tracking
```python
from bytetrack import BYTETracker

# Initialize tracker
tracker = BYTETracker(
    track_thresh=0.5,
    match_thresh=0.8,
    track_buffer=30
)

# Update tracker with detections
tracks = tracker.update(detections, frame_shape)
```

### ResNet50 Re-identification
```python
import torch
from reid.model import ReIDModel

# Load ReID model
reid_model = ReIDModel(embedding_dim=512)
reid_model.load_state_dict(torch.load('reid/reid_model.pth'))

# Extract embedding
embedding = reid_model(image_tensor)

# Cosine similarity
similarity = torch.nn.functional.cosine_similarity(
    query_embedding, 
    track_embedding
)

# Match if similarity > threshold
is_match = similarity > 0.78
```

---

## 📦 File Upload System

### Cloudinary Configuration
```javascript
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Upload image
const result = await cloudinary.uploader.upload(filePath, {
  folder: 'lost-and-found',
  transformation: [
    { width: 1200, crop: 'limit' },
    { quality: 'auto:good' }
  ]
});
```

### Image Processing
```javascript
const multer = require('multer');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images allowed'));
    }
  }
});
```

---

## 🔄 Real-time Features

### Socket.io Events
```javascript
// Server
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // Join user room
  socket.on('join', (userId) => {
    socket.join(`user_${userId}`);
  });
  
  // Emit match notification
  socket.to(`user_${userId}`).emit('match_found', {
    itemId: 'item_id',
    matchScore: 0.92,
    timestamp: new Date()
  });
});

// Client
socket.on('match_found', (data) => {
  showNotification(`Match found for your item! (${data.matchScore * 100}%)`);
});
```

### Firebase Real-time Listeners
```javascript
// Listen to item updates
const unsubscribe = onSnapshot(
  doc(db, "items", itemId),
  (doc) => {
    if (doc.exists()) {
      updateUI(doc.data());
    }
  }
);
```

---

## 🧮 Text Similarity Algorithm

### Verification Matching
```javascript
const stringSimilarity = require('string-similarity');

function verifyAnswer(userAnswer, correctAnswer) {
  const similarity = stringSimilarity.compareTwoStrings(
    userAnswer.toLowerCase().trim(),
    correctAnswer.toLowerCase().trim()
  );
  
  const threshold = 0.85; // 85% similarity required
  return similarity >= threshold;
}
```

---

## 📊 Performance Optimization

### Database Indexing
```javascript
// MongoDB indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ points: -1 }); // Leaderboard
db.items.createIndex({ status: 1, createdAt: -1 });
```

### Caching Strategy
```javascript
// Redis caching (future)
const redis = require('redis');
const client = redis.createClient();

// Cache user profile
await client.setEx(`user:${userId}`, 3600, JSON.stringify(user));

// Retrieve from cache
const cached = await client.get(`user:${userId}`);
```

### Image Optimization
- Lazy loading
- WebP format
- Responsive images
- CDN delivery (Cloudinary)

---

## 🧪 Testing

### Unit Tests (Jest)
```javascript
describe('Authentication', () => {
  test('should hash password correctly', async () => {
    const password = 'testpassword';
    const hashed = await hashPassword(password);
    expect(hashed).not.toBe(password);
    expect(await verifyPassword(password, hashed)).toBe(true);
  });
});
```

### API Testing
```javascript
const request = require('supertest');

describe('POST /api/auth/login', () => {
  test('should login with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123'
      });
    
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('token');
  });
});
```

---

## 🚀 Deployment

### Production Build
```bash
# Frontend build
cd frontend
npm run build
# Output: dist/

# Backend
cd backend
npm start

# AI Service
cd lost-object-detection/api
python server.py
```

### Environment Variables (Production)
- Use secure secret management (AWS Secrets Manager, Azure Key Vault)
- Never commit .env files
- Rotate secrets regularly
- Use different credentials per environment

---

## 📱 Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile browsers (iOS Safari, Chrome Mobile)

---

**Last Updated**: December 2025  
**Version**: 2.0.0
