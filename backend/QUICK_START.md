# 🚀 Quick Start Guide

## Step-by-Step Setup

### 1️⃣ Create .env File

**Location:** `backend/.env`

**Copy this template and fill in your values:**

```env
# REQUIRED
PORT=5000
CLIENT_URL=http://localhost:8080
MONGODB_URI=mongodb://localhost:27017/lost-and-found
JWT_SECRET=change-this-to-random-string-123456789
JWT_EXPIRE=30d

# REQUIRED (for file uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# REQUIRED (for Google login)
GOOGLE_CLIENT_ID=your-google-client-id

# OPTIONAL (for email notifications)
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com
```

---

## 2️⃣ Get Your Keys

### A. MongoDB (Choose One)

**Option 1: Local MongoDB**
- Install MongoDB: https://www.mongodb.com/try/download/community
- Use: `mongodb://localhost:27017/lost-and-found`

**Option 2: MongoDB Atlas (Free Cloud)**
1. Go to: https://www.mongodb.com/cloud/atlas/register
2. Create free account
3. Create cluster (free tier)
4. Create database user
5. Whitelist IP (0.0.0.0/0 for testing)
6. Get connection string from "Connect" button
7. Replace `<password>` with your password

### B. JWT Secret
- Use any random string (32+ characters)
- Example: `my-super-secret-key-12345-abcdefghijklmnop`

### C. Cloudinary (Free)
1. Go to: https://cloudinary.com/users/register/free
2. Sign up (free account)
3. Go to Dashboard
4. Copy: Cloud Name, API Key, API Secret

### D. Google OAuth (Free)
1. Go to: https://console.cloud.google.com/
2. Create new project
3. Enable "Google+ API"
4. Create OAuth 2.0 Client ID
5. Copy Client ID (not secret)

---

## 3️⃣ Start Backend

```bash
cd backend
npm install  # If not done already
npm run dev
```

**Expected output:**
```
✅ MongoDB Connected
🚀 Server running on port 5000
📡 API URL: http://localhost:5000/api
```

---

## 4️⃣ Test the API

Open browser: http://localhost:5000/api/health

Should see:
```json
{
  "status": "OK",
  "timestamp": "...",
  "uptime": ...
}
```

---

## ✅ You're Done!

Backend is now running. Frontend should connect automatically.

---

## 📝 Summary: Where Each Key Goes

| Key | Where to Get | Goes in `.env` |
|-----|-------------|----------------|
| `MONGODB_URI` | MongoDB Atlas or local | ✅ Required |
| `JWT_SECRET` | Generate random string | ✅ Required |
| `CLOUDINARY_*` | cloudinary.com | ✅ Required |
| `GOOGLE_CLIENT_ID` | Google Cloud Console | ✅ Required |
| `EMAIL_*` | Gmail App Password | ⚪ Optional |

**All keys go in:** `backend/.env` (one file!)

