const jwt = require('jsonwebtoken');
const Cadet = require('../models/Cadet');
const OnboardStaff = require('../models/OnboardStaff');
const { JWT_SECRET } = require('./auth');

const extractBearerToken = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return req.headers.authorization.split(' ')[1];
  }
  return null;
};

const protectCadet = async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'cadet') {
      return res.status(403).json({ success: false, message: 'Cadet access required.' });
    }
    const cadet = await Cadet.findById(decoded.id).select('-password');
    if (!cadet) {
      return res.status(401).json({ success: false, message: 'Cadet account not found.' });
    }
    req.cadet = cadet;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Session expired or invalid token.' });
  }
};

const protectStaff = async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Staff authorization required.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'staff') {
      return res.status(403).json({ success: false, message: 'Staff portal access required.' });
    }
    const staff = await OnboardStaff.findById(decoded.id).select('-password');
    if (!staff || !staff.isActive) {
      return res.status(401).json({ success: false, message: 'Staff account is inactive or not found.' });
    }
    req.staff = staff;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Session expired or invalid token.' });
  }
};

const requireStaffPermission = (permission) => {
  return (req, res, next) => {
    if (!req.staff) {
      return res.status(401).json({ success: false, message: 'Staff authorization required.' });
    }
    if (req.staff.isSuperAdmin || req.staff.permissions?.[permission]) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: `Permission denied: requires "${permission}" privilege.`,
    });
  };
};

module.exports = { protectCadet, protectStaff, requireStaffPermission };
