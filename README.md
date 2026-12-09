# NewsLens AI — AI-Powered Indian News Intelligence Platform
> **Analyze. Compare. Understand.**

NewsLens AI is a modern, responsive web application and multi-agent intelligence platform that aggregates real-time English news from top Indian publishers, highlights breaking developments, compares how different newsrooms frame the exact same story, and provides conversational AI summaries.

---

## 📸 Key Features

### 1. Multi-Publisher Indian News Aggregation
Direct real-time intelligence feeds covering:
- **Times of India (TOI)**
- **The Hindu (TH)**
- **The Indian Express (IE)**
- **NDTV 24x7 & Profit**
- **India Today**
- **Hindustan Times (HT)**
- **The Economic Times (ET)**
- **Business Standard (BS)**
- **Moneycontrol (MC)**
- **Mint**

### 2. 17 Specialized English Categories
- Politics, Business, Technology, Sports, Entertainment, Education, Health, Science, World, Finance, Automobile, Environment, Crime, Lifestyle, Startups, Government, Agriculture.

### 3. Signature Feature: "Compare This Article"
- **Publisher Comparison Cards:** Side-by-side headline framing, timestamps, and excerpts.
- **AI Synthesis Report (Gemini LLM / NLP Engine):**
  1. *Common Information* across outlets
  2. *Different Perspectives & Angles*
  3. *Important Differences in Tonality*
  4. *Factual Quantifiers & Figures Emphasized*
  5. *Missing Information & Open Questions*
  6. *Key Takeaways*
  7. *Verified Source References*
- **Cross-Publisher Matrix Table:** Structured grid comparing Angle, Tone, Highlighted Fact, and Source links.

### 4. AI News Assistant (WhatsApp-Style Chatbot)
- Grounded conversational assistant answering questions against active Indian news context.
- Explains complicated economic or political jargon in simple English.
- Instant bullet-point summarization with direct publisher citation pills.
- Chat session persistence in MongoDB.

### 5. Verified Screen Time & Reading Streak Tracker
- **Active Reading Tracking:** Pauses automatically when tab is hidden or user is idle (>45s).
- **Reading Streak Calendar:** Daily active reading streak progression.
- **Points-based Reading Score:** Earned through verified article reading time.
- **Recharts Analytics:** Visual breakdown of Weekly Activity, Category distribution, and Daily Screen Time.

### 6. Premium Modern Design & Themes
- Deep Black & Neon Purple dark theme and clean white light theme.
- Responsive mobile hamburger navigation with smooth transitions.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router DOM v7, Axios, Lucide React, Recharts, Framer Motion |
| **Backend** | Node.js, Express.js, Mongoose, JWT, bcryptjs, rss-parser |
| **AI Microservice** | Python 3, FastAPI, Uvicorn, Google Gemini API, Extractive NLP |
| **Database** | MongoDB Atlas / Local MongoDB (with resilient in-memory fallback) |

---

## 📂 Project Structure

```
newslens-ai/
├── frontend/                     # React + Vite + Tailwind Client
│   ├── src/
│   │   ├── components/           # Navbar, NewsCard, BreakingTicker, TrendingSlider, ComparisonTable, AISummaryModal, etc.
│   │   ├── pages/                # HomePage, ExplorePage, ComparePage, LiveNewsPage, AIAssistantPage, ProfilePage, AuthPage, etc.
│   │   ├── context/              # ThemeContext, AuthContext, ReadingContext
│   │   ├── services/             # Axios API client
│   │   ├── App.jsx               # Routing configuration
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
│
├── backend/                      # Node.js + Express API Server
│   ├── src/
│   │   ├── config/               # MongoDB Mongoose connection & status
│   │   ├── controllers/          # auth, news, article, compare, ai, profile, reading controllers
│   │   ├── middleware/           # JWT authMiddleware & error handling
│   │   ├── models/               # User, Article, SavedArticle, ReadingHistory, Comparison, ChatHistory
│   │   ├── routes/               # Express REST route endpoints
│   │   ├── services/             # newsService (aggregator + cache), aiService (FastAPI client + fallback)
│   │   └── server.js             # Express app entry point
│   └── package.json
│
├── ai-service/                   # Python FastAPI AI Processing Microservice
│   ├── app/
│   │   ├── main.py               # FastAPI router
│   │   ├── summarizer.py         # AI 3-bullet summarizer
│   │   ├── news_comparison.py    # Multi-publisher comparison engine
│   │   ├── article_matcher.py    # Similarity & keyword vector matcher
│   │   ├── keyword_extractor.py  # Topical keyword extractor
│   │   └── ai_chat.py            # Context-grounded conversational agent
│   └── requirements.txt
│
├── start-all.js                  # Master concurrent dev runner
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- (Optional) Python (v3.9+)
- (Optional) MongoDB running locally or MongoDB Atlas connection string

### 1. Installation

Install dependencies for both frontend and backend:
```bash
# In backend/
cd backend
npm install

# In frontend/
cd ../frontend
npm install
```

### 2. Configure Environment Variables

**Backend (`backend/.env`):**
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/newslens
JWT_SECRET=newslens_ai_super_secret_jwt_key_2026
AI_SERVICE_URL=http://localhost:8000
GEMINI_API_KEY=your_gemini_api_key_here
```

**Python AI Service (`ai-service/.env`):**
```env
PORT=8000
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Run the Application

**Option A: Master Concurrent Runner**
```bash
node start-all.js
```

**Option B: Individual Services**
```bash
# Terminal 1 - Backend API (Port 5000)
cd backend
npm run dev

# Terminal 2 - Frontend Dev Server (Port 5173)
cd frontend
npm run dev

# Terminal 3 - (Optional) Python FastAPI Microservice (Port 8000)
cd ai-service
uvicorn app.main:app --reload --port 8000
```

Open your browser to:
👉 **Frontend:** [http://localhost:5173](http://localhost:5173)  
👉 **Backend API:** [http://localhost:5000/api/health](http://localhost:5000/api/health)  

---

## 🛡️ Publisher Attribution & Ethical Aggregation
NewsLens AI respects the copyright and intellectual property of Indian news organizations. It aggregates public headlines and short excerpts with prominent publisher logos, timestamps, and direct backlinks to the full articles on official publisher websites.

---

## 📜 License
ISC License © 2026 NewsLens AI Team.
