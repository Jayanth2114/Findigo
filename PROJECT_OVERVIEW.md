# AI-Powered Lost and Found System
## Complete Project Documentation

---

## 📋 Executive Summary

The **AI-Powered Lost and Found System** is an intelligent platform designed to revolutionize the way lost items are reported, tracked, and recovered. This system combines modern web technologies with advanced AI-powered object detection to create a comprehensive solution for managing lost and found items.

### Key Highlights
- **Real-time AI Detection**: Uses YOLOv8 and ResNet50 for ≥95% accuracy in object identification
- **Cloud-based Architecture**: Firebase for real-time data sync and MongoDB for backend storage
- **Community Engagement**: Points-based reward system to encourage participation
- **Smart Verification**: Multi-layer verification system to prevent fraud
- **Scalable Design**: Built on MERN stack with microservices architecture

---

## 🎯 Project Objectives

### Primary Goals
1. **Automate Lost Item Recovery**: Reduce manual effort in finding lost items through AI-powered CCTV analysis
2. **Community Platform**: Build a community-driven ecosystem where users help each other
3. **Fraud Prevention**: Implement robust verification mechanisms to ensure items reach rightful owners
4. **Real-time Updates**: Provide instant notifications when potential matches are found
5. **Accessibility**: Create an intuitive interface accessible to all user groups

### Success Metrics
- ≥95% object detection accuracy rate
- Sub-second response time for searches
- 24/7 system availability
- User satisfaction score > 4.5/5
- 80%+ successful item recovery rate

---

## 🏗️ System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend Layer                        │
│  React + TypeScript + Vite + Tailwind CSS + shadcn/ui      │
│            (Port 8080 - User Interface)                      │
└────────────────┬────────────────────────────────────────────┘
                 │
                 ├──────────────────────────────────────────┐
                 │                                          │
┌────────────────▼──────────────┐    ┌────────────────────▼──────────┐
│      Backend API Server        │    │   Firebase Services           │
│  Node.js + Express + MongoDB   │    │  Authentication & Firestore   │
│    (Port 5000 - REST API)      │    │    Real-time Database         │
└────────────┬───────────────────┘    └───────────────────────────────┘
             │
             │
┌────────────▼───────────────────────┐
│   AI Detection Service (Python)    │
│  YOLOv8 + ByteTrack + ResNet50    │
│    (Port 5001 - Flask API)         │
└────────────────────────────────────┘
```

### Technology Stack

#### Frontend
- **Framework**: React 18.3.1 with TypeScript
- **Build Tool**: Vite 5.4.19
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: React Query (TanStack Query)
- **Routing**: React Router DOM v6
- **Forms**: React Hook Form + Zod validation
- **Authentication**: Firebase Auth
- **Real-time DB**: Firebase Firestore

#### Backend (Node.js)
- **Runtime**: Node.js
- **Framework**: Express 4.18.2
- **Database**: MongoDB (Mongoose 7.0.3)
- **Authentication**: JWT + Google OAuth 2.0
- **File Upload**: Cloudinary
- **Real-time**: Socket.io 4.6.1
- **Security**: Helmet, CORS, rate limiting
- **Validation**: Express Validator

#### AI Detection Service (Python)
- **Object Detection**: YOLOv8 (Ultralytics)
- **Object Tracking**: ByteTrack
- **Re-identification**: ResNet50 with triplet loss
- **Framework**: PyTorch
- **API**: Flask
- **Image Processing**: OpenCV, PIL

#### External Services
- **Firebase**: Authentication, Firestore, Cloud Storage
- **MongoDB Atlas**: Cloud database
- **Cloudinary**: Image hosting and optimization
- **Google OAuth**: Social login

---

## ⚡ Core Features

### 1. User Authentication & Management
- **Multi-method Login**:
  - Email/Password authentication
  - Google OAuth integration
  - JWT-based session management
- **User Profiles**: Personal dashboard with activity tracking
- **Security**: bcrypt password hashing, secure token storage

### 2. Item Reporting System

#### Report Lost Items
- Detailed item description form
- Multiple image upload (up to 5 images, 10MB each)
- Category selection (Electronics, Clothing, Accessories, Books, etc.)
- Location tracking (where item was lost)
- Date/time logging
- Automatic AI scanning activation

#### Report Found Items
- Similar reporting interface for found items
- Location where item was found
- Optional contact information
- Awaits claim verification

### 3. AI-Powered CCTV Detection

**Workflow**:
1. User uploads lost item image
2. System analyzes CCTV footage using YOLOv8
3. ByteTrack tracks objects across frames
4. ResNet50 generates embeddings for comparison
5. Cosine similarity matching (threshold: 0.78)
6. Results returned with confidence scores

**Technical Details**:
- Detection Accuracy: ≥90% mAP
- Re-identification Accuracy: ≥95%
- Processing: Real-time on GPU (30+ FPS)
- Format Support: MP4, AVI, MOV

### 4. Smart Search & Browse
- **Real-time Search**: Firestore-powered instant filtering
- **Category Filters**: Browse by item type
- **Status Filters**: Lost, Found, Matched, Claimed
- **Location-based**: Search within specific areas
- **Latest First**: Chronological ordering

### 5. Verification & Claims System

**Multi-layer Verification**:
- Location verification (Where was it found?)
- Unique feature identification (3 questions)
- Text similarity matching (85% threshold)
- Maximum 6 attempts to prevent brute-force
- Admin review for disputed claims

### 6. Gamification & Rewards

**Points System**:
- Registration: 0 points (baseline)
- Report Lost Item: +5 points
- Report Found Item: +10 points
- Item Successfully Claimed: +100 points (to original reporter)
- Community Contribution: Bonus points

**Leaderboards**:
- Top contributors
- Most active users
- Recent achievements

### 7. Real-time Notifications
- WebSocket-based instant updates
- Email notifications (via Nodemailer)
- In-app notification center
- Push notifications (future)

### 8. Dashboard & Analytics
- Personal statistics
- Items reported/found
- Success rate
- Points earned
- Activity timeline

---

## 🗄️ Database Schema

### MongoDB Collections

#### Users Collection
```javascript
{
  _id: ObjectId,
  email: String (unique),
  password: String (hashed),
  googleId: String (optional),
  name: String,
  profilePicture: String (URL),
  points: Number (default: 0),
  itemsReported: Number,
  itemsClaimed: Number,
  createdAt: Date,
  lastLogin: Date
}
```

#### Items Collection (Firestore)
```javascript
{
  id: String,
  title: String,
  description: String,
  category: String,
  type: "lost" | "found",
  status: "lost" | "found" | "matched" | "claimed",
  userId: String,
  userEmail: String,
  location: {
    name: String,
    coordinates: {lat: Number, lng: Number} (optional)
  },
  images: [{
    url: String,
    isPrimary: Boolean
  }],
  dateLost: String,
  dateFound: String,
  verification: {
    whereFound: String,
    uniqueFeature1: String,
    uniqueFeature2: String,
    uniqueFeature3: String
  },
  claimAttempts: Number,
  maxAttempts: Number (6),
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

---

## 🚀 Deployment & Setup

### Prerequisites
- Node.js 16+ and npm
- Python 3.8+ and pip
- MongoDB Atlas account
- Firebase project
- Cloudinary account
- Git

### Environment Configuration

#### Backend (.env)
```bash
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your_secret_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
```

#### Frontend (Firebase Config)
```javascript
const firebaseConfig = {
  apiKey: "your_api_key",
  authDomain: "your-app.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-app.appspot.com",
  messagingSenderId: "123456789",
  appId: "your_app_id"
};
```

### Installation Steps

1. **Clone Repository**
   ```bash
   git clone <repository-url>
   cd AI-based-Project
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your credentials
   npm run dev
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **AI Detection Service**
   ```bash
   cd lost-object-detection
   pip install -r requirements.txt
   cd api
   python server.py
   ```

### Firebase Setup
1. Create Firebase project at https://console.firebase.google.com
2. Enable Authentication (Email/Password, Google)
3. Create Firestore database
4. Update security rules (see documentation)
5. Add web app and copy config

---

## 🔒 Security Features

1. **Authentication Security**
   - JWT token-based authentication
   - bcrypt password hashing (10 rounds)
   - Google OAuth 2.0 integration
   - Secure HTTP-only cookies

2. **API Security**
   - Rate limiting (100 requests/15 minutes)
   - CORS configuration
   - Helmet.js security headers
   - Input validation & sanitization
   - SQL injection prevention (Mongoose)

3. **Data Security**
   - Firebase security rules
   - MongoDB access controls
   - Encrypted environment variables
   - Cloudinary secure URLs

4. **Application Security**
   - XSS protection
   - CSRF tokens
   - Maximum claim attempts (6)
   - Text similarity verification

---

## 📊 Performance Metrics

### Expected Performance
- **Page Load Time**: < 2 seconds
- **API Response Time**: < 200ms (average)
- **Search Results**: < 100ms
- **AI Detection**: Real-time processing (30+ FPS on GPU)
- **Database Queries**: < 50ms (indexed)
- **Image Upload**: < 5 seconds (10MB)

### Scalability
- **Concurrent Users**: 1000+ supported
- **Database**: Horizontally scalable (MongoDB sharding)
- **API**: Load balancing capable
- **Storage**: Unlimited (Cloudinary/Firebase)

---

## 🎨 User Interface

### Design Principles
- **Modern Aesthetics**: Glassmorphism, gradients, animations
- **Dark Mode**: Built-in theme support
- **Responsive**: Mobile-first design approach
- **Accessibility**: WCAG 2.1 AA compliant
- **Performance**: Optimized images, lazy loading

### Key Pages
1. **Home**: Landing page with features overview
2. **Login/Signup**: Authentication flows
3. **Dashboard**: User statistics and recent activity
4. **Report Lost**: Form to report lost items
5. **Report Found**: Form to report found items
6. **Search**: Browse and search lost items
7. **AI Detection**: Upload video for CCTV analysis
8. **Assistance**: Help and support center

---

## 🧪 Testing & Quality Assurance

### Testing Strategy
- **Unit Tests**: Jest for backend logic
- **Integration Tests**: API endpoint testing
- **E2E Tests**: User flow validation
- **Performance Tests**: Load testing
- **Security Tests**: Penetration testing

### Quality Metrics
- Code coverage: Target 80%+
- Zero critical vulnerabilities
- Lighthouse score: 90+
- Responsive across devices

---

## 📈 Future Enhancements

### Planned Features
1. **Mobile Apps**: iOS and Android native apps
2. **Push Notifications**: Real-time mobile alerts
3. **Advanced AI**: 
   - Multi-camera tracking
   - 3D object reconstruction
   - Facial recognition (for personal items)
4. **Blockchain**: Immutable verification records
5. **Multi-language**: Internationalization support
6. **Geofencing**: Location-based alerts
7. **Integration**: Campus/building access systems
8. **Analytics**: Advanced reporting dashboard

### Roadmap
- **Q1 2025**: Mobile app beta
- **Q2 2025**: Blockchain integration
- **Q3 2025**: Multi-language support
- **Q4 2025**: Enterprise partnerships

---

## 👥 Team & Contribution

### Project Team
- **Developer**: Jayanth G
- **Contributors**: [Add team members]

### How to Contribute
1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

---

## 📞 Support & Contact

### Documentation
- [API Documentation](backend/API_DOCUMENTATION.md)
- [Setup Guide](SETUP_GUIDE.md)
- [AI Detection Details](lost-object-detection/README.md)

### Getting Help
- Create GitHub Issue
- Email support
- Community forum

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🙏 Acknowledgments

- **YOLOv8**: Ultralytics
- **ByteTrack**: BYTE team
- **Firebase**: Google
- **MongoDB**: MongoDB Inc.
- **shadcn/ui**: shadcn
- **Community**: Open source contributors

---

**Last Updated**: December 2025  
**Version**: 2.0.0  
**Status**: Production Ready
