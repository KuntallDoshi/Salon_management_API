const Attendance = require('../models/Attendance');
const Branch = require('../models/Branch');

const ALLOWED_RADIUS_METRES = 100; //

// Haversine formula
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371000; 
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; 
};

exports.clockIn = async (userId, branchId, latitude, longitude) => {
  const today = new Date().toISOString().split('T')[0];

  const existing = await Attendance.findOne({ userId, date: today });
  if (existing?.clockInAt) throw new Error('You have already clocked in today');

  const branch = await Branch.findById(branchId);
  if (!branch?.latitude || !branch?.longitude) throw new Error('Branch location not configured');

  const distanceMetres = calculateDistance(latitude, longitude, branch.latitude, branch.longitude);
  if (distanceMetres > ALLOWED_RADIUS_METRES) {
    throw new Error(`You must be within 100m of the branch. You are ${Math.round(distanceMetres)}m away.`); //
  }

  const attendance = await Attendance.findOneAndUpdate(
    { userId, date: today },
    {
      $setOnInsert: { userId, branchId, date: today },
      $set: { clockInAt: new Date(), clockInLat: latitude, clockInLng: longitude, isWithinRadius: true, status: 'PRESENT' }
    },
    { upsert: true, new: true }
  );

  return attendance;
};