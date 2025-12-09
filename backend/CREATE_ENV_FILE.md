# 📝 Create .env File - Step by Step

## Your MongoDB Connection String

You provided:
```
mongodb+srv://adminuser:<db_password>@cluster0.zoppp08.mongodb.net/?appName=Cluster0
```

## ✅ Steps to Create .env File

### Step 1: Create the File

1. Go to: `backend/` folder
2. Create a new file named: `.env` (with the dot at the beginning)
3. Copy the content below into it

### Step 2: Update MongoDB URI

**Replace `<db_password>` with your actual MongoDB password**

**Example:**
- If your password is `MyPassword123`
- Change: `mongodb+srv://adminuser:<db_password>@...`
- To: `mongodb+srv://adminuser:MyPassword123@...`

**Also add `/lost-and-found` before the `?`**

**Final format:**
```
mongodb+srv://adminuser:YOUR_PASSWORD@cluster0.zoppp08.mongodb.net/lost-and-found?retryWrites=true&w=majority
```

### Step 3: Copy This Content to .env File

```env
# ============================================
# SERVER CONFIGURATION
# ============================================
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:8080

# ============================================
# DATABASE (MongoDB Atlas)
# ============================================
# ⚠️ REPLACE <db_password> WITH YOUR ACTUAL PASSWORD
# ⚠️ Also add /lost-and-found before the ?
MONGODB_URI=mongodb+srv://adminuser:YOUR_PASSWORD_HERE@cluster0.zoppp08.mongodb.net/lost-and-found?retryWrites=true&w=majority

# ============================================
# AUTHENTICATION (JWT)
# ============================================
# Generate random string at: https://randomkeygen.com/
JWT_SECRET=your-random-secret-key-here-123456789abcdefghijklmnopqrstuvwxyz
JWT_EXPIRE=30d

# ============================================
# GOOGLE OAUTH (For Google Login)
# ============================================
# Get from: https://console.cloud.google.com/
GOOGLE_CLIENT_ID=your-google-client-id-here

# ============================================
# FILE STORAGE (Cloudinary)
# ============================================
# Get from: https://cloudinary.com/ (free account)
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# ============================================
# EMAIL SERVICE (Optional)
# ============================================
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password
EMAIL_FROM=your-email@gmail.com

# ============================================
# PYTHON AI SERVICE (Optional)
# ============================================
PYTHON_AI_SERVICE_URL=http://localhost:8000

# ============================================
# RATE LIMITING (Optional)
# ============================================
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

## 🔧 What to Replace

### 1. MongoDB Password (REQUIRED)
- Find: `YOUR_PASSWORD_HERE`
- Replace with: Your actual MongoDB Atlas password

### 2. JWT Secret (REQUIRED)
- Find: `your-random-secret-key-here-...`
- Replace with: Any random string (32+ characters)
- Generate at: https://randomkeygen.com/

### 3. Cloudinary (REQUIRED for file uploads)
- Get from: https://cloudinary.com/
- Sign up (free)
- Go to Dashboard
- Copy: Cloud Name, API Key, API Secret

### 4. Google Client ID (REQUIRED for Google login)
- Get from: https://console.cloud.google.com/
- Create OAuth 2.0 Client ID
- Copy the Client ID

### 5. Email (OPTIONAL)
- Only if you want email notifications
- Can skip for now

---

## ✅ Quick Example

If your MongoDB password is `MyPass123`, your JWT secret is `abc123xyz`, your file should start like this:

```env
PORT=5000
CLIENT_URL=http://localhost:8080
MONGODB_URI=mongodb+srv://adminuser:MyPass123@cluster0.zoppp08.mongodb.net/lost-and-found?retryWrites=true&w=majority
JWT_SECRET=abc123xyz
...
```

---

## 🚀 After Creating .env

1. Save the file
2. Run: `cd backend && npm run dev`
3. You should see: `✅ MongoDB Connected`

---

## ⚠️ Important Notes

1. **File name must be exactly:** `.env` (with the dot)
2. **Location:** Must be in `backend/` folder
3. **No spaces** around the `=` sign
4. **Password special characters:** If your password has `@`, `#`, `$`, etc., you may need to URL encode them:
   - `@` → `%40`
   - `#` → `%23`
   - `$` → `%24`

---

## 📍 File Location

```
AI-based-Project/
└── backend/
    └── .env    ← Create this file here
```

---

**Need help?** Check `MONGODB_SETUP.md` for detailed MongoDB instructions!

