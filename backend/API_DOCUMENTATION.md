# Backend API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
Most endpoints require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## 🔐 Authentication Routes

### POST /api/auth/google
Google OAuth login/register

**Request Body:**
```json
{
  "token": "google-id-token"
}
```

**Response:**
```json
{
  "success": true,
  "token": "jwt-token",
  "user": { ... }
}
```

### POST /api/auth/register
Register new user

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "password123",
  "studentId": "STU001",
  "department": "Computer Science",
  "year": "3rd Year",
  "phone": "1234567890"
}
```

### POST /api/auth/login
Login user

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

### GET /api/auth/me
Get current user (Protected)

---

## 📦 Lost Items Routes

### POST /api/lost/report
Report a lost item (Protected)

**Request Body:**
```json
{
  "item_name": "iPhone 14 Pro",
  "category": "Electronics",
  "description": "Black iPhone with cracked screen",
  "date_lost": "2024-01-15",
  "location_lost": "Library Building",
  "image_url": "https://...",
  "verification": {
    "whereFound": "Library second floor",
    "uniqueFeature1": "Cracked screen",
    "uniqueFeature2": "Red case",
    "uniqueFeature3": "Sticker on back"
  }
}
```

**Points Awarded:** 50 points

### GET /api/lost/search
Search lost items (Public)

**Query Parameters:**
- `keyword` - Search keyword
- `category` - Filter by category
- `location` - Filter by location
- `limit` - Results limit (default: 50)
- `skip` - Skip results (default: 0)
- `sortBy` - Sort field (default: createdAt)
- `sortOrder` - asc or desc (default: desc)

### GET /api/lost/:id
Get lost item by ID (Public)

---

## 🔍 Found Items Routes

### POST /api/found/report
Report a found item (Protected)

**Request Body:**
```json
{
  "item_name": "iPhone 14 Pro",
  "category": "Electronics",
  "description": "Found black iPhone",
  "date_found": "2024-01-16",
  "location_found": "Cafeteria",
  "image_url": "https://...",
  "verification_text": "broken left earbud"
}
```

**Points Awarded:** 5 points

### POST /api/found/claim
Claim a found item with verification (Protected)

**Request Body:**
```json
{
  "itemId": "item-id-here",
  "verification_text": "broken left earbud"
}
```

**Response:**
```json
{
  "success": true,
  "verified": true,
  "similarity": 95,
  "message": "Claim successful!",
  "data": {
    "item": { ... },
    "pointsAwarded": {
      "claimer": 5,
      "finder": 10
    }
  }
}
```

**Points Awarded:**
- Claimer: 5 points
- Finder: 10 points

### GET /api/found
Get all found items (Public)

**Query Parameters:**
- `category` - Filter by category
- `location` - Filter by location
- `limit` - Results limit
- `skip` - Skip results

### GET /api/found/:id
Get found item by ID (Public)

---

## 🤖 AI Chatbot Routes

### POST /api/chatbot/query
Query the chatbot (Protected)

**Request Body:**
```json
{
  "question": "How do I report a lost item?",
  "sessionId": "optional-session-id"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "answer": "To report a lost item...",
    "confidence": 85,
    "sessionId": "session-id",
    "source": "knowledge_base"
  }
}
```

### GET /api/chatbot/history
Get chat history (Protected)

**Query Parameters:**
- `sessionId` - Filter by session
- `limit` - Results limit

### DELETE /api/chatbot/session/:sessionId
Clear chat session (Protected)

---

## 🎥 AI Detection Routes

### POST /api/ai/upload-video
Upload video for AI detection (Protected)

**Request:** Multipart form data
- `item_image` - Image file of the item
- `video_clip` - CCTV video file

**Response:**
```json
{
  "success": true,
  "message": "Video uploaded successfully. AI detection is processing...",
  "data": {
    "detectionId": "detection-id",
    "status": "processing",
    "itemImageUrl": "https://...",
    "videoUrl": "https://..."
  }
}
```

### GET /api/ai/detection/:id
Get AI detection status (Protected)

### GET /api/ai/history
Get user's AI detection history (Protected)

---

## 📊 Dashboard Routes

### GET /api/dashboard/user
Get user dashboard data (Protected)

**Response:**
```json
{
  "success": true,
  "data": {
    "profile": { ... },
    "stats": {
      "totalPoints": 150,
      "itemsReported": 5,
      "itemsClaimed": 2,
      "aiDetectionsCount": 3,
      "chatSessions": 10,
      "unreadNotifications": 3
    },
    "recentActivity": {
      "lostItems": [ ... ],
      "foundItems": [ ... ],
      "aiDetections": [ ... ],
      "recentChats": [ ... ],
      "notifications": [ ... ]
    }
  }
}
```

### GET /api/dashboard/leaderboard
Get leaderboard (Public)

**Query Parameters:**
- `limit` - Results limit (default: 50)
- `sortBy` - Sort by: points, itemsReported, itemsReturned

### GET /api/dashboard/notifications
Get user notifications (Protected)

**Query Parameters:**
- `limit` - Results limit
- `unreadOnly` - true/false

### PUT /api/dashboard/notifications/:id/read
Mark notification as read (Protected)

### PUT /api/dashboard/notifications/read-all
Mark all notifications as read (Protected)

---

## 📝 Items Routes (Legacy - Still Available)

### GET /api/items
Get all items (Public)

### GET /api/items/:id
Get item by ID (Public)

### POST /api/items
Create item (Protected)

### PUT /api/items/:id/claim
Claim item (Protected)

---

## ✅ Claims Routes (Legacy - Still Available)

### POST /api/claims/verify/:itemId
Verify claim for lost item (Protected)

### GET /api/claims/status/:itemId
Get claim status (Protected)

---

## Points System

- **Report Lost Item:** 50 points
- **Report Found Item:** 5 points
- **Successfully Claim Item:** 5 points (claimer)
- **Item Claimed (as finder):** 10 points

---

## Error Responses

All errors follow this format:
```json
{
  "success": false,
  "message": "Error message here"
}
```

Common HTTP Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `404` - Not Found
- `500` - Server Error

