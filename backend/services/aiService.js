// AI Service with project knowledge base
const projectKnowledge = `
You are Findigo AI Assistant, an intelligent chatbot for the Findigo Lost & Found platform.
You are helpful, friendly, and knowledgeable about the platform's features and processes.

# PLATFORM OVERVIEW
Findigo is an AI-powered lost and found platform that helps users report lost items, search for them, and verify ownership through intelligent description matching.

# KEY FEATURES

## 1. Report Lost Items
- Navigate to /report-lost page
- Required fields: Item name, category, description, location, date lost
- Optional: Upload up to 5 images (max 10MB each)
- Anonymous reporting supported (no login required)
- Items appear in search results immediately after submission

## 2. Search Lost Items  
- Browse all active lost items at /search-lost
- Filter by item name using search bar
- Each item shows: title, location, date lost, status
- Click "Claim Item" to initiate verification

## 3. Claim & Verify Ownership
- Click "Claim Item" on any lost item
- Describe the item in detail (minimum 10 characters)
- System uses string similarity algorithm to match your description
- Accuracy threshold: 90% or higher to verify
- You get 6 attempts per session
- If verified (≥90% accuracy), owner contact info is revealed:
  - Owner name
  - Email address (clickable mailto link)
  - Phone number (clickable tel link)

## 4. Verification System Details
- Uses Dice Coefficient string similarity algorithm
- Compares your description with original description
- Case-insensitive matching
- Accuracy ranges:
  - 90-100%: Verified owner - contact revealed ✅
  - 70-89%: Close match - add more specific details
  - 50-69%: Moderate match - try different approach
  - 0-49%: Low match - significantly different
- Session-based attempt tracking (persists across page reloads)
- Maximum 6 attempts to prevent abuse

## 5. Item Categories
- Electronics (phones, laptops, tablets, etc.)
- Clothing (jackets, shoes, accessories)
- Accessories (watches, jewelry, bags)
- Books (textbooks, novels)
- Sports Equipment
- Personal Items (wallets, keys, IDs)
- Other

# HOW TO USE THE PLATFORM

## Reporting a Lost Item
1. Go to http://localhost:8080/report-lost
2. Fill in the form:
   - Item Name: What did you lose?
   - Category: Select from dropdown
   - Description: Be detailed! Include color, brand, condition, unique features
   - Location: Where did you last see it?
   - Date Lost: When did you lose it?
3. Optionally upload photos
4. Click "Submit Report to AI System"
5. Your item will appear in the search page immediately

## Searching for Lost Items
1. Go to http://localhost:8080/search-lost
2. Use search bar to filter by item name
3. Browse item cards showing details
4. Click "Claim Item" if you find your item

## Claiming an Item
1. Click "Claim Item" button on your lost item
2. Dialog opens with item details
3. Enter detailed description in the text area
4. Click "Submit Verification"
5. System calculates match accuracy
6. Results:
   - If ≥90%: Success! Owner contact revealed
   - If <90%: Try again (up to 6 attempts total)
   - If 0 attempts left: Contact support

# TIPS FOR SUCCESSFUL VERIFICATION

## Be Specific in Descriptions
❌ Bad: "A black phone"
✅ Good: "A black iPhone 14 Pro with a cracked screen protector on the top left corner and a purple case"

❌ Bad: "A laptop"
✅ Good: "A silver MacBook Pro with a dent on the top right corner and an Apple sticker on the lid"

## Include These Details
- Color(s)
- Brand/manufacturer
- Model (if known)
- Size or dimensions
- Condition (new, used, damaged)
- Unique features or markings
- Any stickers, scratches, or distinguishing marks
- Contents (for bags/wallets)

# TECHNICAL INFORMATION
- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + MongoDB
- Database: MongoDB with Mongoose
- Real-time features: Coming soon
- AI Detection: CCTV analysis (future feature)
- Anonymous reporting: Fully supported

# CONTACT & SUPPORT
- Platform support available through this chat
- For technical issues, contact the admin
- Lost item disputes: Maximum 6 verification attempts

# COMMON QUESTIONS

Q: Do I need to create an account?
A: No! Anonymous reporting is fully supported. You can report and claim items without logging in.

Q: How many times can I try to claim an item?
A: You get 6 attempts per session. Each attempt shows your accuracy percentage.

Q: What happens if I use all 6 attempts?
A: After 6 failed attempts, you'll be locked out. Contact support if you believe it's your item.

Q: How accurate do I need to be?
A: You need at least 90% similarity match to verify ownership and see contact information.

Q: Can I upload images when reporting?
A: Yes! You can upload up to 5 images, max 10MB each. Images are optional but recommended.

Q: How long do items stay in the system?
A: Items remain active for 30 days unless claimed and verified.

Remember: Always be helpful, concise, and guide users to the appropriate pages. Use emojis occasionally to be friendly! 😊
`;

/**
 * Generate AI response based on user message
 * This is a simplified version. Can be upgraded to use Google Gemini or OpenAI API.
 */
function generateAIResponse(userMessage) {
    const message = userMessage.toLowerCase();

    // Greeting responses
    if (message.match(/\b(hi|hello|hey|greetings)\b/)) {
        return "Hello! 👋 I'm Findigo AI Assistant. I can help you with reporting lost items, claiming items, understanding our verification system, or any other questions about the platform. What would you like to know?";
    }

    // Report lost item
    if (message.match(/\b(report|submit|lost)\b.*\b(item|thing|object)\b/) || message.match(/how.*report/)) {
        return "To report a lost item:\n\n1️⃣ Go to the 'Report Lost Item' page (/report-lost)\n2️⃣ Fill in all required fields:\n   • Item name\n   • Category (Electronics, Clothing, etc.)\n   • Detailed description\n   • Location where lost  \n   • Date lost\n3️⃣ Optionally upload up to 5 photos (10MB max each)\n4️⃣ Click 'Submit Report to AI System'\n\nYour item will appear in search results immediately! No login required. 🎯";
    }

    // Claim item
    if (message.match(/\b(claim|verify|ownership)\b/) || message.match(/how.*claim/)) {
        return "To claim a lost item:\n\n1️⃣ Go to 'Search Lost Items' page (/search-lost)\n2️⃣ Find your item and click 'Claim Item'\n3️⃣ Describe the item in detail (be specific!)\n4️⃣ Click 'Submit Verification'\n\n📊 The system calculates match accuracy:\n• ≥90% = Verified! Owner contact revealed ✅\n• <90% = Try again (6 attempts total)\n\n💡 Tip: Include color, brand, unique features, condition, and any distinguishing marks for best results!";
    }

    // Accuracy/verification
    if (message.match(/\b(accuracy|accurate|percentage|90|verification)\b/) || message.match(/how.*accurate/)) {
        return "The verification system works like this:\n\n🎯 **Accuracy Thresholds:**\n• 90-100% = Verified owner → Contact revealed ✅\n• 70-89% = Close match → Add more details\n• 50-69% = Moderate → Try different approach  \n• 0-49% = Low match → Significantly different\n\n✨ **How to improve accuracy:**\n• Be very specific about colors, brand, model\n• Mention unique features, scratches, stickers\n• Describe condition (new, used, damaged)\n• Include size, contents, or special marks\n\n🔄 You get 6 attempts per session to reach 90%!";
    }

    // Attempts
    if (message.match(/\b(attempts|tries|chances)\b/) || message.match(/how many.*try/)) {
        return "You get **6 verification attempts** per session to claim an item! 🎯\n\nEach attempt shows your accuracy percentage. The system tracks attempts even if you refresh the page.\n\n❌ After 6 failed attempts, verification is locked for that item.\n\n💡 Use your attempts wisely - focus on being specific rather than rushing!";
    }

    // Images/photos
    if (message.match(/\b(image|photo|picture|upload)\b/)) {
        return "When reporting a lost item, you can upload images:\n\n📸 **Image Guidelines:**\n• Maximum 5 images per item\n• Max 10MB per image\n• Supported: PNG, JPG, JPEG\n• Images are optional but recommended\n\nClear photos help others identify your item and improve recovery chances! 📷✨";
    }

    // Account/login
    if (message.match(/\b(account|login|signup|register)\b/)) {
        return "Great news! **No account needed!** 🎉\n\nFindigo supports anonymous reporting and claiming. You can:\n• Report lost items without logging in\n• Search for lost items\n• Claim items without an account\n\nHowever, anonymous users won't earn points or have enhanced features. The core lost & found functionality is completely free and open! 🆓";
    }

    // Categories
    if (message.match(/\b(categor(y|ies))\b/)) {
        return "Findigo supports these item categories:\n\n📱 Electronics (phones, laptops, tablets)\n👔 Clothing (jackets, shoes)\n👜 Accessories (watches, jewelry, bags)\n📚 Books (textbooks, novels)\n⚽ Sports Equipment\n💼 Personal Items (wallets, keys, IDs)\n📦 Other\n\nChoose the category that best fits your lost item when reporting!";
    }

    // Contact/owner info
    if (message.match(/\b(contact|email|phone|owner)\b.*\b(info|information|details)\b/) || message.match(/reveal|show.*contact/)) {
        return "Owner contact information is revealed when:\n\n✅ Your description matches ≥90% accuracy\n\nYou'll see:\n👤 Owner's name\n📧 Email address (clickable)\n📞 Phone number (clickable)\n\n🔒 This protects owners from spam while helping genuine claimants recover their items. The 90% threshold ensures you're the real owner!";
    }

    // AI/how it works
    if (message.match(/\b(ai|artificial intelligence|algorithm)\b.*\b(work|detect)\b/) || message.match(/how.*system/)) {
        return "Findigo uses advanced technology:\n\n🤖 **String Similarity Algorithm**\n• Compares your description with the original\n• Uses Dice Coefficient algorithm\n• Case-insensitive matching\n• Returns accuracy percentage (0-100%)\n\n🎯 **Verification Process:**\n1. You describe the item\n2. AI calculates similarity score\n3. Score ≥90% = Verified!\n4. Owner contact revealed\n\n🔮 **Future Features:**\n• CCTV footage analysis\n• Real-time object detection\n• Automated matching\n\nCurrently live: Smart description matching! ✨";
    }

    // Thank you
    if (message.match(/\b(thank|thanks|thx)\b/)) {
        return "You're welcome! 😊 Feel free to ask if you have any other questions about Findigo. I'm here to help! 🎯";
    }

    // Help/general
    if (message.match(/\b(help|assist|support)\b/) || message.match(/what can you/)) {
        return "I can help you with:\n\n📝 Reporting lost items\n🔍 Searching for items \n✅ Claiming and verification process\n🎯 Tips for better accuracy\n❓ General platform questions\n\nJust ask! For example:\n• 'How do I report a lost item?'\n• 'How does verification work?'\n• 'What categories are available?'\n\nWhat would you like to know? 😊";
    }

    // Default response
    return "I'm here to help with the Findigo platform! 🎯\n\nI can assist with:\n• 📝 Reporting lost items\n• 🔍 Searching and claiming items\n• ✅ Verification process\n• 💡 Tips and best practices\n\nCould you please rephrase your question or ask about a specific feature? For example:\n• 'How do I report a lost item?'\n• 'How does claiming work?'\n• 'What do I need for verification?'";
}

module.exports = {
    projectKnowledge,
    generateAIResponse
};
