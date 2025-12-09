# Google OAuth Setup - Callback URL Information

## 🔍 Current Implementation

The backend uses **ID Token Verification** (not authorization code flow), which means:

- ✅ **No backend callback URL is needed**
- ✅ The frontend handles the OAuth flow
- ✅ Frontend gets the ID token from Google
- ✅ Frontend sends the token to backend: `POST /api/auth/google`

## 📍 Authorized Redirect URI

Since we're using **ID token flow**, the redirect URI should be your **frontend URL**, not a backend URL.

### For Development:
```
http://localhost:8080
```

### For Production:
```
https://your-domain.com
```

## ✅ What to Add in Google Cloud Console

When creating OAuth 2.0 Client ID in Google Cloud Console:

1. **Application type:** Web application
2. **Authorized redirect URIs:** 
   - `http://localhost:8080` (for development)
   - `https://your-production-domain.com` (for production)

**Note:** You do NOT need to add a backend callback URL like `http://localhost:5000/api/auth/google/callback` because the backend doesn't handle the OAuth redirect flow.

## 🔄 How It Works

1. User clicks "Sign in with Google" on frontend
2. Frontend redirects to Google OAuth
3. User authorizes on Google
4. Google redirects back to frontend with ID token
5. Frontend sends ID token to backend: `POST /api/auth/google`
6. Backend verifies the token and creates/logs in user

## 📝 Summary

**Authorized Redirect URI in Google Cloud Console:**
- ✅ `http://localhost:8080` (development)
- ❌ NOT `http://localhost:5000/api/auth/google/callback` (not needed)

The backend endpoint `POST /api/auth/google` is not a callback URL - it's an API endpoint that receives the ID token from the frontend.

