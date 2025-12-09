# System Architecture & Design
## AI-Powered Lost and Found System

---

## 🏛️ Architecture Overview

### System Design Philosophy

The system follows a **microservices architecture** with three main components:
1. **Frontend** - User interface (React + Firebase)
2. **Backend** - Business logic API (Node.js + MongoDB)
3. **AI Service** - Object detection (Python + PyTorch)

This separation ensures:
- **Scalability**: Each service can scale independently
- **Maintainability**: Clear separation of concerns
- **Flexibility**: Easy to swap or upgrade individual components
- **Performance**: Optimized technology stack for each domain

---

## 📐 System Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        A[Web Browser]
        B[Mobile App - Future]
    end
    
    subgraph "Frontend Layer - Port 8080"
        C[React Application]
        D[Firebase SDK]
        E[State Management - React Query]
    end
    
    subgraph "Authentication & Real-time"
        F[Firebase Auth]
        G[Firestore Database]
        H[Firebase Storage]
    end
    
    subgraph "Backend Layer - Port 5000"
        I[Express API Server]
        J[Socket.io Server]
        K[JWT Middleware]
        L[Rate Limiter]
    end
    
    subgraph "Data Layer"
        M[(MongoDB Atlas)]
        N[Cloudinary CDN]
    end
    
    subgraph "AI Services - Port 5001"
        O[Flask API]
        P[YOLOv8 Detector]
        Q[ByteTrack Tracker]
        R[ResNet50 ReID]
    end
    
    subgraph "External Services"
        S[Google OAuth]
        T[Email Service]
    end
    
    A --> C
    B -.-> C
    C --> D
    C --> I
    D --> F
    D --> G
    D --> H
    I --> K
    I --> L
    I --> M
    I --> N
    I --> J
    I --> O
    I --> S
    I --> T
    O --> P
    P --> Q
    Q --> R
    
    style C fill:#61dafb
    style I fill:#68a063
    style O fill:#3776ab
    style M fill:#4db33d
    style G fill:#ffca28
```

---

## 🔄 Data Flow Diagrams

### 1. User Registration Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant FB as Firebase Auth
    participant BE as Backend API
    participant DB as MongoDB
    participant FS as Firestore

    U->>F: Enter credentials
    F->>FB: Register user
    FB-->>F: User ID + Token
    F->>BE: POST /api/auth/register
    BE->>DB: Create user document
    DB-->>BE: User saved
    BE->>FS: Create user profile
    FS-->>BE: Profile created
    BE-->>F: Success + JWT
    F-->>U: Redirect to dashboard
```

### 2. Report Lost Item Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant CL as Cloudinary
    participant FS as Firestore
    participant BE as Backend
    participant DB as MongoDB

    U->>F: Fill item form + upload images
    F->>CL: Upload images
    CL-->>F: Image URLs
    F->>FS: Create item document
    FS-->>F: Item ID
    F->>BE: Update user points (+5)
    BE->>DB: Increment points
    DB-->>BE: Updated
    BE-->>F: Points updated
    F-->>U: Success notification
```

### 3. AI Detection Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant BE as Backend
    participant AI as AI Service
    participant YOLO as YOLOv8
    participant BT as ByteTrack
    participant R50 as ResNet50

    U->>F: Upload video + query image
    F->>BE: POST /api/detection/detect
    BE->>AI: Forward request
    AI->>YOLO: Detect objects per frame
    YOLO-->>AI: Detections
    AI->>BT: Track objects
    BT-->>AI: Object tracks
    AI->>R50: Extract embeddings
    R50-->>AI: Embeddings
    AI->>AI: Compare with query
    AI-->>BE: Match results
    BE-->>F: Detection results
    F-->>U: Show matches + video
```

### 4. Claim Verification Flow

```mermaid
sequenceDiagram
    participant C as Claimer
    participant F as Frontend
    participant FS as Firestore
    participant BE as Backend
    participant O as Original Owner

    C->>F: Submit claim answers
    F->>FS: Get item verification data
    FS-->>F: Verification answers
    F->>F: Text similarity check
    alt Answers match (≥85%)
        F->>FS: Update item status to "claimed"
        F->>BE: Award points (+100 to owner)
        BE-->>O: Email notification
        F-->>C: Success - contact owner
    else Answers don't match
        F->>FS: Increment claim attempts
        alt Attempts < 6
            F-->>C: Try again (X attempts left)
        else Attempts ≥ 6
            F->>FS: Lock item for admin review
            F-->>C: Too many failed attempts
        end
    end
```

---

## 🗂️ Component Architecture

### Frontend Component Tree

```
App
├── Router
│   ├── PublicRoutes
│   │   ├── Home
│   │   ├── Login
│   │   └── Register
│   │
│   └── ProtectedRoutes (requires auth)
│       ├── Dashboard
│       │   ├── StatsCards
│       │   ├── RecentActivity
│       │   └── PointsDisplay
│       │
│       ├── ReportLost
│       │   ├── ItemForm
│       │   ├── ImageUpload
│       │   └── VerificationQuestions
│       │
│       ├── ReportFound
│       │   ├── FoundItemForm
│       │   └── ImageUpload
│       │
│       ├── SearchLost
│       │   ├── SearchBar
│       │   ├── ItemGrid
│       │   │   └── ItemCard[]
│       │   └── ClaimDialog
│       │
│       ├── AIDetection
│       │   ├── VideoUpload
│       │   ├── QueryImageUpload
│       │   ├── DetectionResults
│       │   └── AnnotatedVideo
│       │
│       └── Assistance
│           ├── FAQ
│           ├── ContactSupport
│           └── ChatBot
│
└── GlobalComponents
    ├── Navigation
    ├── Footer
    ├── Toast Notifications
    └── Loading Spinner
```

### Backend Module Structure

```
backend/
├── server.js (Entry point)
│
├── routes/
│   ├── auth.js          # Authentication endpoints
│   ├── items.js         # Item CRUD operations
│   ├── users.js         # User profile management
│   ├── detection.js     # AI detection proxy
│   └── chat.js          # AI chatbot
│
├── middleware/
│   ├── auth.js          # JWT verification
│   └── validation.js    # Input validation
│
├── models/
│   ├── User.js          # User schema
│   ├── Item.js          # Item schema (MongoDB)
│   ├── Notification.js  # Notification schema
│   └── Detection.js     # Detection results schema
│
├── services/
│   └── aiService.js     # AI detection integration
│
└── utils/
    ├── cloudinary.js    # Image upload utilities
    └── email.js         # Email sending utilities
```

### AI Service Module Structure

```
lost-object-detection/
├── api/
│   └── server.py        # Flask API server
│
├── detector/
│   ├── train.py         # YOLOv8 training
│   ├── data.yaml        # Dataset config
│   └── best.pt          # Trained model
│
├── reid/
│   ├── model.py         # ResNet50 architecture
│   ├── train_reid.py    # ReID training
│   └── reid_model.pth   # Trained weights
│
└── inference/
    ├── bytetrack/
    │   └── tracker.py   # ByteTrack implementation
    ├── infer_video.py   # Main inference pipeline
    └── utils.py         # Helper functions
```

---

## 🔌 API Integration Points

### Frontend ↔ Firebase

```javascript
// Authentication
signInWithEmailAndPassword(auth, email, password)
signInWithPopup(auth, googleProvider)

// Firestore real-time
onSnapshot(collection(db, "items"), callback)

// Storage
uploadBytes(storageRef, file)
```

### Frontend ↔ Backend API

```javascript
// Axios configuration
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Endpoints used
POST /api/auth/register
POST /api/auth/login
GET  /api/users/profile
POST /api/detection/detect
```

### Backend ↔ AI Service

```javascript
// HTTP proxy to Python service
const response = await axios.post('http://localhost:5001/api/detect', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: 300000 // 5 minutes for video processing
});
```

---

## 🗃️ Database Schema Relationships

```mermaid
erDiagram
    USER ||--o{ ITEM : reports
    USER ||--o{ CLAIM : makes
    ITEM ||--o{ CLAIM : receives
    ITEM ||--o{ IMAGE : contains
    ITEM ||--o{ DETECTION : has
    
    USER {
        ObjectId _id PK
        string email UK
        string password
        string googleId UK
        string name
        int points
        int itemsReported
        int itemsClaimed
        date createdAt
    }
    
    ITEM {
        string id PK
        string title
        string description
        string category
        string type
        string status
        string userId FK
        object location
        array images
        date dateLost
        object verification
        int claimAttempts
        timestamp createdAt
    }
    
    CLAIM {
        ObjectId _id PK
        string itemId FK
        string claimerId FK
        object answers
        boolean verified
        date claimedAt
    }
    
    IMAGE {
        ObjectId _id PK
        string itemId FK
        string url
        boolean isPrimary
        string publicId
    }
    
    DETECTION {
        ObjectId _id PK
        string itemId FK
        string videoUrl
        array matches
        float accuracy
        date processedAt
    }
```

---

## 🔐 Security Architecture

### Authentication Flow

```mermaid
graph LR
    A[User Login] --> B{Auth Method?}
    B -->|Email/Password| C[Firebase Auth]
    B -->|Google OAuth| D[Google Sign-In]
    C --> E[Firebase ID Token]
    D --> E
    E --> F[Backend Verification]
    F --> G{Valid?}
    G -->|Yes| H[Generate JWT]
    G -->|No| I[Reject]
    H --> J[Return JWT to Client]
    J --> K[Store in localStorage]
    K --> L[Use for API requests]
```

### Security Layers

1. **Network Layer**
   - HTTPS encryption
   - CORS policy
   - Rate limiting

2. **Application Layer**
   - JWT authentication
   - Firebase security rules
   - Input validation
   - SQL injection prevention

3. **Data Layer**
   - Password hashing (bcrypt)
   - MongoDB access control
   - Environment variable encryption

---

## ⚡ Performance Optimization Strategies

### 1. Frontend Optimization
- **Code Splitting**: React.lazy() for route-based splitting
- **Lazy Loading**: Images load on scroll
- **Memoization**: React.memo() for expensive components
- **Virtual Scrolling**: For large item lists

### 2. Backend Optimization
- **Database Indexing**: All query fields indexed
- **Connection Pooling**: MongoDB connection reuse
- **Compression**: Gzip response compression
- **Caching**: Redis for frequently accessed data (future)

### 3. AI Service Optimization
- **GPU Acceleration**: CUDA for model inference
- **Batch Processing**: Process multiple frames together
- **Model Quantization**: Reduced precision for faster inference
- **Frame Sampling**: Process every Nth frame for long videos

---

## 🔄 Scalability Design

### Horizontal Scaling Strategy

```mermaid
graph TB
    LB[Load Balancer]
    
    subgraph "Frontend Instances"
        FE1[Frontend 1]
        FE2[Frontend 2]
        FE3[Frontend N]
    end
    
    subgraph "Backend Instances"
        BE1[Backend 1]
        BE2[Backend 2]
        BE3[Backend N]
    end
    
    subgraph "AI Instances"
        AI1[AI Service 1 - GPU]
        AI2[AI Service 2 - GPU]
    end
    
    subgraph "Data Layer"
        DB[(MongoDB Cluster)]
        FS[(Firestore)]
        RD[(Redis Cache)]
    end
    
    LB --> FE1
    LB --> FE2
    LB --> FE3
    
    FE1 --> BE1
    FE2 --> BE2
    FE3 --> BE3
    
    BE1 --> DB
    BE2 --> DB
    BE3 --> DB
    
    BE1 --> RD
    BE2 --> RD
    
    BE1 --> AI1
    BE2 --> AI2
    
    FE1 --> FS
    FE2 --> FS
    FE3 --> FS
```

---

## 🚀 Deployment Architecture

### Development Environment
```
Local Machine
├── Frontend: http://localhost:8080
├── Backend:  http://localhost:5000
└── AI:       http://localhost:5001
```

### Production Environment (Proposed)
```
Cloud Infrastructure
├── Frontend: Vercel/Netlify (CDN)
├── Backend:  AWS EC2 / Google Cloud Run
├── AI:       AWS EC2 with GPU instances
├── Database: MongoDB Atlas (M10+)
└── Storage:  Cloudinary, Firebase Storage
```

---

## 📊 Monitoring & Logging

### Logging Strategy
```javascript
// Winston logger configuration
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});
```

### Metrics to Track
- API response times
- Error rates
- User activity
- AI detection accuracy
- Database query performance
- Server resource usage

---

## 🔮 Future Architecture Enhancements

1. **Microservices**: Split backend into smaller services
2. **Message Queue**: RabbitMQ/Redis for async processing
3. **CDN**: CloudFlare for static asset delivery
4. **Container Orchestration**: Kubernetes for deployment
5. **Serverless**: AWS Lambda for AI detection
6. **GraphQL**: Replace REST API
7. **Real-time**: Replace Socket.io with WebRTC

---

**Last Updated**: December 2025  
**Version**: 2.0.0
