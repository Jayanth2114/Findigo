# Environment Variables Setup Guide

## 📍 Where to Enter Keys

All keys go in **ONE file**: `backend/.env`

Create this file in the `backend/` folder.

---

## 🔑 Required Keys (Must Have)

### 1. MongoDB Database Connection

**Key:** `MONGODB_URI`

**Where to get it:**

**Option A: Local MongoDB**
```env
MONGODB_URI=mongodb://localhost:27017/lost-and-found
```
- If you have MongoDB installed locally, use this
- Make sure MongoDB is running

**Option B: MongoDB Atlas (Cloud - Recommended)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Sign up for free account
3. Create a new cluster (free tier available)
4. Click "Connect" → "Connect your application"
5. Copy the connection string
6. Replace `<password>` with your database password
7. Example:
```env
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/lost-and-found?retryWrites=true&w=majority
```

---

### 2. JWT Secret (For Authentication)

**Key:** `JWT_SECRET`

**What it is:** A random secret string to sign JWT tokens

**How to generate:**
- Use any random string (at least 32 characters)
- You can use: https://randomkeygen.com/
- Or generate in Node.js: `require('crypto').randomBytes(64).toString('hex')`

**Example:**
```env
JWT_SECRET=my-super-secret-jwt-key-12345-abcdefghijklmnopqrstuvwxyz
```

**⚠️ Important:** Keep this secret! Don't share it publicly.

---

### 3. Google OAuth Client ID (For Google Login)

**Key:** `GOOGLE_CLIENT_ID`

**Where to get it:**

1. Go to https://console.cloud.google.com/
2. Create a new project (or select existing)
3. Enable "Google+ API" or "Google Identity API"
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client ID"
5. Application type: "Web application"
6. Authorized redirect URIs: `http://localhost:8080` (or your frontend URL)
7. Copy the "Client ID" (not the secret)
8. Paste it here:
```env
GOOGLE_CLIENT_ID=123456789-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com
```

**Note:** If you're not using Google login, you can leave this empty, but Google OAuth won't work.

---

### 4. Cloudinary (For Image/Video Uploads)

**Keys:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

**Where to get them:**

1. Go to https://cloudinary.com/
2. Sign up for free account
3. Go to Dashboard
4. You'll see:
   - **Cloud name** (e.g., `my-cloud-name`)
   - **API Key** (e.g., `123456789012345`)
   - **API Secret** (e.g., `abcdefghijklmnopqrstuvwxyz123456`)

**Example:**
```env
CLOUDINARY_CLOUD_NAME=my-cloud-name
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=abcdefghijklmnopqrstuvwxyz123456
```

**Note:** Free tier includes 25GB storage and 25GB bandwidth per month.

---

## ⚙️ Optional Keys (Can Skip for Now)

### 5. Email Service (For Email Notifications)

**Keys:** `EMAIL_SERVICE`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`

**Where to get them:**

**For Gmail:**
1. Go to your Google Account settings
2. Enable "2-Step Verification"
3. Go to "App Passwords"
4. Generate an app password for "Mail"
5. Use that password (not your regular Gmail password)

**Example:**
```env
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password-here
EMAIL_FROM=your-email@gmail.com
```

**Note:** If you skip this, notifications will still work via Socket.IO, just no emails.

---

### 6. Python AI Service (For CCTV Detection)

**Key:** `PYTHON_AI_SERVICE_URL`

**What it is:** URL of your Python AI microservice (if you have one running)

**Example:**
```env
PYTHON_AI_SERVICE_URL=http://localhost:8000
```

**Note:** If you skip this, the AI detection endpoint will use a fallback simulation.

---

## 📝 Complete .env File Template

Create `backend/.env` with this content:

```env
# ============================================
# REQUIRED - Must fill these
# ============================================

# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:8080

# MongoDB Database (REQUIRED)
# Option 1: Local MongoDB
MONGODB_URI=mongodb://localhost:27017/lost-and-found

# Option 2: MongoDB Atlas (Cloud)
# MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/lost-and-found?retryWrites=true&w=majority

# JWT Secret (REQUIRED)
# Generate a random string (at least 32 characters)
JWT_SECRET=your-super-secret-jwt-key-change-this-to-random-string
JWT_EXPIRE=30d

# Google OAuth (REQUIRED for Google login)
# Get from: https://console.cloud.google.com/
GOOGLE_CLIENT_ID=your-google-client-id-here

# Cloudinary (REQUIRED for file uploads)
# Get from: https://cloudinary.com/
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# ============================================
# OPTIONAL - Can skip these
# ============================================

# Email Service (Optional - for email notifications)
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com

# Python AI Service (Optional - for CCTV detection)
PYTHON_AI_SERVICE_URL=http://localhost:8000

# Rate Limiting (Optional - defaults provided)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 🚀 Quick Setup Steps

### Step 1: Create the .env file
```bash
cd backend
# Create .env file (copy the template above)
```

### Step 2: Fill Required Keys

**Minimum required to run:**
1. ✅ `MONGODB_URI` - Database connection
2. ✅ `JWT_SECRET` - Any random string
3. ✅ `CLOUDINARY_*` - For file uploads
4. ✅ `GOOGLE_CLIENT_ID` - Only if using Google login

### Step 3: Start the server
```bash
npm run dev
```

---

## 📋 Checklist

- [ ] Created `backend/.env` file
- [ ] Added MongoDB connection string
- [ ] Added JWT secret (random string)
- [ ] Added Cloudinary credentials (if using file uploads)
- [ ] Added Google Client ID (if using Google login)
- [ ] (Optional) Added email credentials
- [ ] (Optional) Added Python AI service URL

---

## ⚠️ Important Notes

1. **Never commit `.env` to Git** - It contains secrets!
2. **Keep JWT_SECRET secure** - Don't share it
3. **MongoDB Atlas is free** - Recommended for easy setup
4. **Cloudinary free tier** - 25GB storage, good for testing
5. **Google OAuth** - Free, but requires Google Cloud account

---

## 🆘 Troubleshooting

### "MongoDB connection error"
- Check if MongoDB is running (if local)
- Verify MongoDB URI is correct
- Check internet connection (if using Atlas)

### "Cloudinary error"
- Verify all 3 Cloudinary keys are correct
- Check Cloudinary dashboard for account status

### "Google OAuth error"
- Verify Client ID is correct
- Check redirect URI matches frontend URL
- Ensure Google+ API is enabled

---

## 💡 Quick Start (Minimal Setup)

If you want to test quickly, minimum setup:

```env
# Minimum .env file
PORT=5000
CLIENT_URL=http://localhost:8080
MONGODB_URI=mongodb://localhost:27017/lost-and-found
JWT_SECRET=test-secret-key-12345-change-in-production
GOOGLE_CLIENT_ID=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

**Note:** Some features won't work without Cloudinary and Google OAuth, but the server will start.

---

**Need help?** Check the main README or API documentation!

