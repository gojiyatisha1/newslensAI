import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { memoryStore } from '../models/store.js';

const JWT_SECRET = process.env.JWT_SECRET || 'newslens_ai_super_secret_jwt_key_2026';

export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token required. Please sign in.',
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    // Try finding in DB or memoryStore
    let user = null;
    try {
      user = await User.findById(decoded.id).select('-password');
    } catch (e) {
      // DB might be offline
    }

    if (!user) {
      user = memoryStore.users.find((u) => u._id === decoded.id || u.email === decoded.email);
    }

    if (!user) {
      // Auto-reconstruct user from decoded JWT token so sessions never break
      user = {
        _id: decoded.id,
        fullName: decoded.fullName || 'User',
        email: decoded.email,
        themePreference: 'dark',
      };
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please sign in again.',
    });
  }
};

export const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = {
        _id: decoded.id,
        fullName: decoded.fullName || 'User',
        email: decoded.email,
      };
    } catch (e) {
      // Ignore
    }
  }
  next();
};
