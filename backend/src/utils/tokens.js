import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signAccessToken = (payload) =>
  jwt.sign(payload, env.jwtAccessSecret, { expiresIn: env.jwtAccessExpires });

// Refresh tokens carry a unique id (jti) so they can be tracked, rotated and
// revoked server-side.
export const signRefreshToken = (payload) =>
  jwt.sign({ ...payload, jti: crypto.randomUUID() }, env.jwtRefreshSecret, { expiresIn: env.jwtRefreshExpires });

export const verifyAccessToken = (token) => jwt.verify(token, env.jwtAccessSecret);
export const verifyRefreshToken = (token) => jwt.verify(token, env.jwtRefreshSecret);

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Convert a duration such as "7d", "12h" or "900s" to milliseconds.
export const durationToMs = (value, fallbackMs = 7 * 24 * 60 * 60 * 1000) => {
  const match = /^(\d+)\s*(ms|s|m|h|d|w)?$/i.exec(String(value || '').trim());
  if (!match) return fallbackMs;
  const amount = Number.parseInt(match[1], 10);
  const unit = (match[2] || 'ms').toLowerCase();
  const multipliers = { ms: 1, s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000, w: 7 * 24 * 60 * 60 * 1000 };
  return amount * (multipliers[unit] || 1);
};

const refreshMaxAge = durationToMs(env.jwtRefreshExpires);

export const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  path: '/api/v1/auth',
  maxAge: refreshMaxAge,
};

export const REFRESH_TOKEN_TTL_MS = refreshMaxAge;
