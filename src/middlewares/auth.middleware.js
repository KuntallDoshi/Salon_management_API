// const jwt = require('jsonwebtoken');
// const User = require('../models/User');

// const protect = async (req, res, next) => {
//   let token;
//   if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
//     try {
//       token = req.headers.authorization.split(' ')[1];
//       const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      
//       req.user = await User.findById(decoded._id).select('-password');
//       next();
//     } catch (error) {
//       return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
//     }
//   }
//   if (!token) {
//     return res.status(401).json({ success: false, message: 'Not authorized, no token' });
//   }
// };

// const authorize = (...roles) => {
//   return (req, res, next) => {
//     if (!roles.includes(req.user.role)) {
//       return res.status(403).json({ success: false, message: 'User role not authorized' });
//     }
//     next();
//   };
// };

// module.exports = { protect, authorize };

const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;
  
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      
      // 🚀 FIXED: Changed decoded._id to decoded.id (matches your login payload)
      req.user = await User.findById(decoded.id).select('-password');
      
      // 🚀 THE GHOST TOKEN FIX: If the user was deleted from the DB, block them!
      if (!req.user) {
        return res.status(401).json({ 
          success: false, 
          message: 'The user belonging to this token no longer exists. Please log in again.' 
        });
      }

      next();
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
  }
  
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    // 🚀 Extra safety check just in case!
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'User role not authorized' });
    }
    next();
  };
};

module.exports = { protect, authorize };