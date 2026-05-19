const Attendance = require('../models/Attendance');
const Branch = require('../models/Branch');
const User = require('../models/User');

// 🚀 PRODUCTION SETTING: 150 meters
const ALLOWED_RADIUS_METRES = 150; 
const HALF_DAY_THRESHOLD_MINUTES = 240; // 4 hours

// Helper: Haversine formula (Calculates exact distance over the curve of the Earth)
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371000; // Earth radius in metres
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; 
};

// Helper: Get today's date in YYYY-MM-DD
const getTodayDate = () => new Date().toISOString().split('T')[0];

// ─── STAFF ROUTES ─────────────────────────────────────────────────────────

exports.getTodayStatus = async (req, res) => {
  try {
    const today = getTodayDate();
    const attendance = await Attendance.findOne({ userId: req.user._id, date: today }).lean();

    res.status(200).json({
      success: true,
      data: {
        date: today,
        hasClockedIn: !!attendance?.sessions?.length && !attendance.sessions[attendance.sessions.length - 1].clockOutAt,
        hasClockedOut: !!attendance?.sessions?.length && !!attendance.sessions[attendance.sessions.length - 1].clockOutAt,
        clockInAt: attendance?.sessions?.[0]?.clockInAt || null, 
        clockOutAt: attendance?.sessions?.[attendance.sessions.length - 1]?.clockOutAt || null, 
        totalMinutes: attendance?.totalMinutes || 0,
        status: attendance?.status || null,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.clockIn = async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const userId = req.user._id;
    const today = getTodayDate();

    const user = await User.findById(userId).populate('branchId').lean();
    if (!user || !user.branchId) return res.status(400).json({ success: false, message: 'No branch assigned.' });

    const branchLat = user.branchId.latitude;
    const branchLng = user.branchId.longitude;

    if (branchLat && branchLng && latitude && longitude) {
      const distance = calculateDistance(branchLat, branchLng, latitude, longitude);
      
      if (distance > ALLOWED_RADIUS_METRES) {
        return res.status(403).json({ 
          success: false, 
          message: `You are too far from the salon (${Math.round(distance)}m away). Please get closer to clock in.` 
        });
      }
    } else if (!branchLat || !branchLng) {
      return res.status(400).json({ 
        success: false, 
        message: 'Branch GPS coordinates are missing. Please contact Admin.' 
      });
    }

    let attendance = await Attendance.findOne({ userId, date: today });

    if (attendance) {
      const lastSession = attendance.sessions[attendance.sessions.length - 1];
      if (lastSession && !lastSession.clockOutAt) {
        return res.status(400).json({ success: false, message: 'Already clocked in.' });
      }
      
      attendance.sessions.push({ clockInAt: new Date(), clockInLat: latitude, clockInLng: longitude });
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        userId, branchId: user.branchId._id, date: today,
        sessions: [{ clockInAt: new Date(), clockInLat: latitude, clockInLng: longitude }],
        status: 'present' // 🚀 FIXED: Lowercase to match your MongoDB Enum schema
      });
    }

    console.log("✅ CLOCK IN: Added new session for today.");
    res.status(200).json({ success: true, message: 'Clocked in successfully', data: attendance });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.clockOut = async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const userId = req.user._id;
    const today = getTodayDate();

    const attendance = await Attendance.findOne({ userId, date: today });
    if (!attendance || attendance.sessions.length === 0) {
      return res.status(400).json({ success: false, message: 'You have not clocked in today.' });
    }

    const lastSession = attendance.sessions[attendance.sessions.length - 1];
    
    if (lastSession.clockOutAt) {
      return res.status(400).json({ success: false, message: 'You are already clocked out.' });
    }

    const outTime = new Date();
    lastSession.clockOutAt = outTime;
    lastSession.clockOutLat = latitude;
    lastSession.clockOutLng = longitude;
    
    lastSession.sessionMinutes = Math.floor((outTime.getTime() - lastSession.clockInAt.getTime()) / 1000 / 60);
    attendance.totalMinutes = attendance.sessions.reduce((total, s) => total + (s.sessionMinutes || 0), 0);
    
    if (attendance.totalMinutes < HALF_DAY_THRESHOLD_MINUTES) {
      attendance.status = 'half_day'; // 🚀 FIXED: Lowercase
    } else {
      attendance.status = 'present';  // 🚀 FIXED: Lowercase
    }
    
    await attendance.save();

    console.log("✅ CLOCK OUT: Closed session. Total mins today:", attendance.totalMinutes);
    res.status(200).json({ success: true, message: 'Clocked out successfully', data: attendance });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── ADMIN ROUTES ─────────────────────────────────────────────────────────

exports.getStaffLogs = async (req, res) => {
  try {
    const staffId = req.params.staffId;
    if (req.user.role === 'STAFF' && req.user._id.toString() !== staffId) {
      return res.status(403).json({ success: false, message: 'Access Denied: You can only view your own attendance logs.' });
    }
    const logs = await Attendance.find({ userId: staffId }).sort({ date: -1 }).lean();
    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.myHistory = async (req, res) => {
  try {
    const history = await Attendance.find({ userId: req.user._id }).sort({ date: -1 }).lean();
    res.status(200).json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.findAllAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 10, userId, branchId, date, dateFrom, dateTo, status } = req.query;
    const skip = (page - 1) * limit;

    const filter = {};
    if (userId) filter.userId = userId;
    if (branchId) filter.branchId = branchId;
    if (status) filter.status = status;
    if (date) filter.date = date;
    else if (dateFrom || dateTo) {
      filter.date = {};
      if (dateFrom) filter.date.$gte = dateFrom;
      if (dateTo) filter.date.$lte = dateTo;
    }

    const records = await Attendance.find(filter)
      .populate('userId', 'name email')
      .populate('branchId', 'name')
      .sort({ date: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Attendance.countDocuments(filter);

    res.status(200).json({ success: true, data: records, total, page, limit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.adminUpdate = async (req, res) => {
  try {
    const { status, adminNote, clockInTime, clockOutTime } = req.body;
    const attendance = await Attendance.findById(req.params.id);

    if (!attendance) return res.status(404).json({ success: false, message: 'Record not found' });

    attendance.status = status;
    attendance.manuallyUpdated = true;
    attendance.adminNote = adminNote || null;

    if (clockInTime && attendance.sessions.length > 0) {
      const [hours, minutes] = clockInTime.split(':').map(Number);
      const clockIn = new Date(`${attendance.date}T00:00:00.000Z`);
      clockIn.setUTCHours(hours, minutes, 0, 0);
      attendance.sessions[0].clockInAt = clockIn;
    }

    if (clockOutTime && attendance.sessions.length > 0) {
      const [hours, minutes] = clockOutTime.split(':').map(Number);
      const clockOut = new Date(`${attendance.date}T00:00:00.000Z`);
      clockOut.setUTCHours(hours, minutes, 0, 0);
      attendance.sessions[attendance.sessions.length - 1].clockOutAt = clockOut;
    }

    attendance.totalMinutes = attendance.sessions.reduce((total, s) => {
      if (s.clockInAt && s.clockOutAt) {
        s.sessionMinutes = Math.floor((s.clockOutAt.getTime() - s.clockInAt.getTime()) / 1000 / 60);
        return total + s.sessionMinutes;
      }
      return total;
    }, 0);

    await attendance.save();
    res.status(200).json({ success: true, message: 'Updated successfully', data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};