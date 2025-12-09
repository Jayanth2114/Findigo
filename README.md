# AI-Powered Lost and Found System

A comprehensive lost and found platform with AI-powered CCTV object detection, verification system, and community points.

## Features

- **User Authentication**: Secure login/signup with JWT
- **Points System**: 
  - 0 points on registration/login
  - 50 points for reporting items
  - 100 points when your reported item is claimed
- **Verification System**: Lost items include verification questions (where found, unique features)
- **Claim Verification**: Text matching system with 6 attempts max
- **AI CCTV Detection**: Advanced object detection and tracking in video footage
- **Real-time Notifications**: Socket.io for instant updates
- **Image Upload**: Cloudinary integration

## Project Structure

```
AI-based-Project/
├── backend/          # Node.js/Express API
├── frontend/         # React frontend
└── lost-object-detection/  # AI detection system
```

## Quick Start

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your credentials
npm run dev
```

### Frontend Setup
```bash
cd frontend
npm install
npm start
```

### AI Detection System
```bash
cd lost-object-detection
pip install -r requirements.txt
# See lost-object-detection/README.md for detailed setup
```

## Environment Variables

See `backend/.env.example` for required environment variables.

## Documentation

- [Backend API Documentation](backend/README.md)
- [AI Detection System](lost-object-detection/README.md)
- [Frontend Guide](frontend/README.md)




