import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, getDBStatus } from './config/db.js';

import authRoutes from './routes/authRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
import articleRoutes from './routes/articleRoutes.js';
import compareRoutes from './routes/compareRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import readingRoutes from './routes/readingRoutes.js';
import { NewsService } from './services/newsService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Connect Database
connectDB();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/compare', compareRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/reading', readingRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    platform: 'NewsLens AI — Analyze. Compare. Understand.',
    timestamp: new Date().toISOString(),
    database: getDBStatus(),
  });
});

// Serve frontend static build if present
const frontendDistPath = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDistPath));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'API route not found' });
  }
  const indexPath = path.join(frontendDistPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.send('NewsLens AI Backend is running. Frontend build is active on port 5173.');
    }
  });
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 NewsLens AI Server is active on http://localhost:${PORT}`);
  console.log(`📡 Monitored Indian Publishers: TOI, The Hindu, NDTV, IE, HT, ET, Mint, BS, MC`);
  console.log(`⚡ API Health: http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);
  // Pre-warm RSS cache in background so first page load & search are instant
  NewsService.fetchPublisherFeeds().catch(() => {});
});

export default app;
