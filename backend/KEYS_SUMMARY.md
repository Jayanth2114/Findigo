# 🔑 Required Keys Summary

## 📍 Where to Fill: `backend/.env` file

Create this file in the `backend/` folder.

---

## ✅ REQUIRED KEYS (Must Have)

### 1. **MONGODB_URI**
- **What:** Database connection string
- **Where to get:** You already have it! Just replace `<db_password>` with your actual password
- **Format:** `mongodb+srv://adminuser:YOUR_PASSWORD@cluster0.zoppp08.mongodb.net/lost-and-found?retryWrites=true&w=majority`

### 2. **JWT_SECRET**
- **What:** Secret key for authentication
- **Where to get:** Generate random string at https://randomkeygen.com/
- **Format:** Any random 32+ character string

### 3. **CLOUDINARY_CLOUD_NAME**
- **What:** Cloudinary cloud name
- **Where to get:** https://cloudinary.com/ → Sign up → Dashboard
- **Format:** Copy "Cloud name" from dashboard

### 4. **CLOUDINARY_API_KEY**
- **What:** Cloudinary API key
- **Where to get:** Same as above → Dashboard → Copy "API Key"

### 5. **CLOUDINARY_API_SECRET**
- **What:** Cloudinary API secret
- **Where to get:** Same as above → Dashboard → Copy "API Secret"

### 6. **GOOGLE_CLIENT_ID**
- **What:** Google OAuth Client ID
- **Where to get:** https://console.cloud.google.com/ → Create OAuth 2.0 Client ID
- **Format:** Copy "Client ID" (not the secret)

---

## ⚪ OPTIONAL KEYS (Can Skip)

### 7. **EMAIL_SERVICE, EMAIL_USER, EMAIL_PASS, EMAIL_FROM**
- **What:** For email notifications
- **Required:** NO (notifications work without it)
- **Where to get:** Gmail App Password from https://myaccount.google.com/apppasswords

### 8. **PYTHON_AI_SERVICE_URL**
- **What:** Python AI service URL
- **Required:** NO (fallback will be used)
- **Format:** `http://localhost:8000`

---

## 📝 Quick Reference

| Key | Required? | Where to Get |
|-----|-----------|--------------|
| MONGODB_URI | ✅ Yes | Replace password in your connection string |
| JWT_SECRET | ✅ Yes | https://randomkeygen.com/ |
| CLOUDINARY_CLOUD_NAME | ✅ Yes | https://cloudinary.com/ |
| CLOUDINARY_API_KEY | ✅ Yes | https://cloudinary.com/ |
| CLOUDINARY_API_SECRET | ✅ Yes | https://cloudinary.com/ |
| GOOGLE_CLIENT_ID | ✅ Yes | https://console.cloud.google.com/ |
| EMAIL_* | ⚪ No | Gmail App Passwords |
| PYTHON_AI_SERVICE_URL | ⚪ No | Your Python service |

---

## 🚀 After Filling Keys

1. Save `.env` file
2. Run: `cd backend && npm run dev`
3. Should see: `✅ MongoDB Connected`

---

**For detailed instructions, see:** `REQUIRED_KEYS.txt` or `ENV_SETUP_GUIDE.md`

