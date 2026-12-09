import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { memoryStore } from '../models/store.js';
import { getDBStatus } from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'newslens_ai_super_secret_jwt_key_2026';
const DEMO_SEED_HASH = '$2a$10$demoHashedPasswordDummyForAuth';
const RESET_CODE_TTL_MS = 15 * 60 * 1000;

const hashResetCode = (code) =>
  crypto.createHash('sha256').update(String(code).trim()).digest('hex');

const findUserByEmail = async (normalizedEmail) => {
  if (getDBStatus().connected) {
    const dbUser = await User.findOne({ email: normalizedEmail });
    if (dbUser) return { user: dbUser, source: 'db' };
  }
  const memUser = memoryStore.users.find((u) => u.email === normalizedEmail);
  return memUser ? { user: memUser, source: 'memory' } : { user: null, source: null };
};

export const register = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide full name, email, and password.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const { user: existingUser } = await findUserByEmail(normalizedEmail);

    if (existingUser) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let newUser = null;
    if (getDBStatus().connected) {
      newUser = await User.create({
        fullName,
        email: normalizedEmail,
        password: hashedPassword,
        themePreference: 'dark',
      });
    } else {
      newUser = {
        _id: `user_${Date.now()}`,
        fullName,
        email: normalizedEmail,
        password: hashedPassword,
        themePreference: 'dark',
        createdAt: new Date().toISOString(),
      };
      memoryStore.users.push(newUser);
    }

    const token = jwt.sign(
      { id: newUser._id, email: newUser.email, fullName: newUser.fullName },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      token,
      user: {
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        themePreference: newUser.themePreference,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const { user } = await findUserByEmail(normalizedEmail);

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid credentials. User not found.' });
    }

    const isMatch = await bcrypt.compare(password, user.password).catch(() => false);
    // Allow demo seed user login only while its untouched dummy hash is still active
    const allowBypass = normalizedEmail === 'demo@newslens.ai' && user.password === DEMO_SEED_HASH;

    if (!isMatch && !allowBypass) {
      return res.status(400).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, fullName: user.fullName },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        themePreference: user.themePreference,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

/** Generate and store a 6-digit password reset verification code. */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter your registered email address.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const { user, source } = await findUserByEmail(normalizedEmail);

    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email address.' });
    }

    const resetCode = crypto.randomInt(100000, 1000000).toString();
    const codeHash = hashResetCode(resetCode);
    const expiresAt = new Date(Date.now() + RESET_CODE_TTL_MS);

    if (source === 'db') {
      user.resetPasswordCode = codeHash;
      user.resetPasswordExpires = expiresAt;
      await user.save();
    } else {
      memoryStore.passwordResets[normalizedEmail] = {
        codeHash,
        expiresAt: expiresAt.getTime(),
      };
    }

    console.log(`[Auth] Password reset code for ${normalizedEmail}: ${resetCode}`);

    return res.status(200).json({
      success: true,
      message: `Reset verification code generated for ${normalizedEmail}. Enter the code and your new password below.`,
      resetCode,
      expiresInMinutes: 15,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ success: false, message: 'Failed to process password reset request.' });
  }
};

/** Verify the 6-digit reset code and persist the newly hashed password. */
export const resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email, verification code, and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const { user, source } = await findUserByEmail(normalizedEmail);

    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email address.' });
    }

    const incomingHash = hashResetCode(code);
    const nowMs = Date.now();

    if (source === 'db') {
      const expiresMs = user.resetPasswordExpires ? new Date(user.resetPasswordExpires).getTime() : 0;
      if (!user.resetPasswordCode || user.resetPasswordCode !== incomingHash || expiresMs < nowMs) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired verification code. Please request a new code.',
        });
      }
    } else {
      const resetEntry = memoryStore.passwordResets?.[normalizedEmail];
      if (!resetEntry || resetEntry.codeHash !== incomingHash || resetEntry.expiresAt < nowMs) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired verification code. Please request a new code.',
        });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    if (source === 'db') {
      user.password = hashedPassword;
      user.resetPasswordCode = null;
      user.resetPasswordExpires = null;
      await user.save();
    } else {
      user.password = hashedPassword;
      delete memoryStore.passwordResets[normalizedEmail];
    }

    return res.status(200).json({
      success: true,
      message: 'Password reset successful! You can now sign in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
};

export const getProfile = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve profile.' });
  }
};
