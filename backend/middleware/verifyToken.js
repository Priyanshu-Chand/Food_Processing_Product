import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const verifyToken = async (req, res, next) => {
  const authorizationHeader = req.headers.authorization ?? '';
  const token = authorizationHeader.startsWith('Bearer ')
    ? authorizationHeader.slice(7)
    : null;

  if (!token) {
    res.status(401).json({
      success: false,
      error: {
        message: 'Authentication token is required.',
        details: null,
      },
    });
    return;
  }

  try {
    const tokenUser = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(tokenUser.id).select('name email role provider');
    if (!user) {
      res.status(401).json({
        success: false,
        error: { message: 'Authentication token is no longer valid.', details: null },
      });
      return;
    }
    req.user = { id: user.id, name: user.name, email: user.email, role: user.role, provider: user.provider };
    next();
  } catch {
    res.status(401).json({
      success: false,
      error: {
        message: 'Invalid or expired authentication token.',
        details: null,
      },
    });
  }
};

export default verifyToken;

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403).json({
      success: false,
      error: { message: 'You do not have permission to access this resource.', details: null },
    });
    return;
  }

  next();
};
