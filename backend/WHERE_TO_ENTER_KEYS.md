# 🔑 Where to Enter All Keys - Simple Guide

## 📍 ONE FILE: `backend/.env`

**All keys go in this single file:** `backend/.env`

Create this file in the `backend/` folder.

---

## 📋 Complete List of Keys

### ✅ REQUIRED Keys (Must Have)

| Key Name | What It's For | Where to Get It |
|----------|--------------|-----------------|
| `MONGODB_URI` | Database connection | MongoDB Atlas (free) or local MongoDB |
| `JWT_SECRET` | Authentication tokens | Generate random string |
| `CLOUDINARY_CLOUD_NAME` | File storage | cloudinary.com (free account) |
| `CLOUDINARY_API_KEY` | File storage | cloudinary.com dashboard |
| `CLOUDINARY_API_SECRET` | File storage | cloudinary.com dashboard |
| `GOOGLE_CLIENT_ID` | Google login | Google Cloud Console |

### ⚪ OPTIONAL Keys (Can Skip)

| Key Name | What It's For | Where to Get It |
|----------|--------------|-----------------|
| `EMAIL_SERVICE` | Email notifications | Gmail settings |
| `EMAIL_USER` | Email notifications | Your email |
| `EMAIL_PASS` | Email notifications | Gmail app password |
| `EMAIL_FROM` | Email notifications | Your email |
| `PYTHON_AI_SERVICE_URL` | CCTV AI detection | Your Python service URL |

---

## 🎯 Step-by-Step: Where to Get Each Key

### 1. MongoDB URI

**What:** Database connection string

**Where to get:**
- **Option A (Cloud - Recommended):**
  1. Go to: https://www.mongodb.com/cloud/atlas/register
  2. Sign up (free)
  3. Create cluster
  4. Click "Connect" → "Connect your application"
  5. Copy the connection string
  6. Replace `<password>` with your password

- **Option B (Local):**
  - Install MongoDB locally
  - Use: `mongodb://localhost:27017/lost-and-found`

**Enter in `.env`:**
```env
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/lost-and-found
```

---

### 2. JWT Secret

**What:** Secret key for authentication tokens

**Where to get:**
- Generate any random string (32+ characters)
- Use: https://randomkeygen.com/
- Or use: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

**Enter in `.env`:**
```env
JWT_SECRET=your-random-secret-key-here-123456789abcdef
```

---

### 3. Cloudinary (3 Keys)

**What:** For uploading images and videos

**Where to get:**
1. Go to: https://cloudinary.com/users/register/free
2. Sign up (free account - 25GB storage)
3. Go to Dashboard
4. You'll see 3 values:
   - **Cloud name** (e.g., `dabc123`)
   - **API Key** (e.g., `123456789012345`)
   - **API Secret** (e.g., `abcdefghijklmnopqrstuvwxyz`)

**Enter in `.env`:**
```env
CLOUDINARY_CLOUD_NAME=dabc123
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=abcdefghijklmnopqrstuvwxyz
```

---

### 4. Google Client ID

**What:** For Google OAuth login

**Where to get:**
1. Go to: https://console.cloud.google.com/
2. Create new project (or select existing)
3. Go to "APIs & Services" → "Credentials"
4. Click "Create Credentials" → "OAuth 2.0 Client ID"
5. Application type: "Web application"
6. Authorized redirect URIs: `http://localhost:8080`
7. Copy the **Client ID** (not the secret!)

**Enter in `.env`:**
```env
GOOGLE_CLIENT_ID=123456789-abcdefghijklmnop.apps.googleusercontent.com
```

---

### 5. Email (Optional - 4 Keys)

**What:** For sending email notifications

**Where to get (Gmail):**
1. Go to: https://myaccount.google.com/security
2. Enable "2-Step Verification"
3. Go to "App Passwords"
4. Generate password for "Mail"
5. Use that password (not your regular password)

**Enter in `.env`:**
```env
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-16-digit-app-password
EMAIL_FROM=your-email@gmail.com
```

**Note:** If you skip this, notifications still work via Socket.IO, just no emails.

---

## 📝 Complete .env File Example

Create `backend/.env` with this (replace with your actual values):

```env
# ============================================
# SERVER CONFIGURATION
# ============================================
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:8080

# ============================================
# DATABASE (REQUIRED)
# ============================================
# MongoDB Atlas (Cloud) - Recommended
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/lost-and-found?retryWrites=true&w=majority

# OR Local MongoDB
# MONGODB_URI=mongodb://localhost:27017/lost-and-found

# ============================================
# AUTHENTICATION (REQUIRED)
# ============================================
JWT_SECRET=your-random-secret-key-change-this-123456789abcdef
JWT_EXPIRE=30d

# ============================================
# GOOGLE OAUTH (REQUIRED for Google login)
# ============================================
GOOGLE_CLIENT_ID=123456789-abcdefghijklmnop.apps.googleusercontent.com

# ============================================
# FILE STORAGE (REQUIRED for uploads)
# ============================================
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# ============================================
# EMAIL (OPTIONAL)
# ============================================
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com

# ============================================
# AI SERVICE (OPTIONAL)
# ============================================
PYTHON_AI_SERVICE_URL=http://localhost:8000

# ============================================
# RATE LIMITING (OPTIONAL - defaults work)
# ============================================
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## ✅ Quick Checklist

- [ ] Created `backend/.env` file
- [ ] Added `MONGODB_URI` (from MongoDB Atlas or local)
- [ ] Added `JWT_SECRET` (random string)
- [ ] Added `CLOUDINARY_CLOUD_NAME` (from cloudinary.com)
- [ ] Added `CLOUDINARY_API_KEY` (from cloudinary.com)
- [ ] Added `CLOUDINARY_API_SECRET` (from cloudinary.com)
- [ ] Added `GOOGLE_CLIENT_ID` (from Google Cloud Console)
- [ ] (Optional) Added email credentials
- [ ] (Optional) Added Python AI service URL

---

## 🎯 Minimum to Start

**Absolute minimum to run the server:**

```env
PORT=5000
CLIENT_URL=http://localhost:8080
MONGODB_URI=mongodb://localhost:27017/lost-and-found
JWT_SECRET=test-secret-123
```

**But you'll need Cloudinary for file uploads and Google Client ID for Google login to work properly.**

---

## 📍 File Location

```
AI-based-Project/
└── backend/
    └── .env          ← CREATE THIS FILE HERE
```

**That's it! All keys go in this one file.**

---

## 🆘 Need Help?

- **MongoDB:** https://www.mongodb.com/docs/atlas/getting-started/
- **Cloudinary:** https://cloudinary.com/documentation
- **Google OAuth:** https://developers.google.com/identity/protocols/oauth2

---

**Remember:** Never commit `.env` to Git! It contains secrets.

