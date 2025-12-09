# MongoDB Setup Instructions

## ✅ Your MongoDB Connection String

You provided:
```
mongodb+srv://adminuser:<db_password>@cluster0.zoppp08.mongodb.net/?appName=Cluster0
```

## 🔧 What You Need to Do

### Step 1: Replace `<db_password>`

Replace `<db_password>` with your **actual MongoDB Atlas password** (the one you set when creating the database user).

**Example:**
If your password is `MyPassword123`, change:
```
mongodb+srv://adminuser:<db_password>@cluster0.zoppp08.mongodb.net/
```
To:
```
mongodb+srv://adminuser:MyPassword123@cluster0.zoppp08.mongodb.net/
```

### Step 2: Add Database Name

Add `/lost-and-found` before the `?` in the connection string.

**Final format should be:**
```
mongodb+srv://adminuser:YOUR_PASSWORD@cluster0.zoppp08.mongodb.net/lost-and-found?retryWrites=true&w=majority
```

## 📝 Complete Example

If your password is `MySecurePass123`, your final `MONGODB_URI` should be:

```env
MONGODB_URI=mongodb+srv://adminuser:MySecurePass123@cluster0.zoppp08.mongodb.net/lost-and-found?retryWrites=true&w=majority
```

## ⚠️ Important Notes

1. **No spaces** in the password when pasting
2. **Special characters** in password might need URL encoding:
   - `@` becomes `%40`
   - `#` becomes `%23`
   - `$` becomes `%24`
   - `%` becomes `%25`
   - `&` becomes `%26`
   - `+` becomes `%2B`
   - `=` becomes `%3D`

3. **Database name** (`lost-and-found`) will be created automatically if it doesn't exist

## ✅ Test Your Connection

After updating `.env`, test the connection:

```bash
cd backend
npm run dev
```

You should see:
```
✅ MongoDB Connected
🚀 Server running on port 5000
```

If you see an error, check:
- Password is correct
- IP address is whitelisted in MongoDB Atlas (Network Access)
- Connection string format is correct

## 🔒 Security Reminder

- Never commit `.env` file to Git
- Keep your MongoDB password secure
- Use strong passwords

