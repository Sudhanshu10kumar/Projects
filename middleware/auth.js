import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

export default function (req, res, next) {
  const h = req.headers.authorization;
  if (!h) return next();
  const parts = h.split(' ');
  if (parts.length !== 2) return next();
  const token = parts[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.username = decoded.username;
  } catch (e) {
    // ignore invalid token
  }
  next();
}
