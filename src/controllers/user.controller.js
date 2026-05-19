const User = require('../models/User');
const Visit = require('../models/Visit');
const Attendance = require('../models/Attendance');
// ─── GET ALL ACTIVE USERS (Staff) ────────────────────────────────────────
exports.getAllUsers = async (req, res) => {
  try {
    // Only return active staff
    const users = await User.find({ isActive: true }).lean();
    res.status(200).json({ success: true, message: 'Users fetched successfully', data: users }); //
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
exports.updateMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Only allow updating name and phone
    if (req.body.name) user.name = req.body.name;
    if (req.body.phone) user.phone = req.body.phone;

    await user.save();

    res.status(200).json({ success: true, message: 'Profile updated successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// 🚀 NEW: Returns the full profile (including loans) to the logged-in staff member
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).lean();
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ─── GET USER BY ID ──────────────────────────────────────────────────────
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).lean(); //
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' }); //
    }

    res.status(200).json({ success: true, message: 'User fetched successfully', data: user }); //
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ─── GET STAFF BY BRANCH ID ──────────────────────────────────────────────
// // ─── GET STAFF BY BRANCH (WITH ADMIN OVERRIDE) ───
// exports.getStaffByBranch = async (req, res) => {
//   try {
//     const branchId = req.params.branchId;
//     const { role: userRole } = req.user; 
//     const { search, role: filterRole } = req.query;
    
//     // 🚀 NEW: Get the role of the person making the request
//     const { role } = req.user; 

//     // Base query: Only active users
//     let query = { isActive: true };

//     // 🔒 If they are a MANAGER or STAFF, lock the list to their specific branch only!
//     if (role === 'MANAGER' || role === 'STAFF') {
//       query.branchId = branchId;
//     }
//     // If they are an ADMIN, the query stays as { isActive: true }, fetching EVERYONE!

//     const staff = await User.find(query)
//       .select('-password -accessibleRoutes -resetPasswordToken -resetPasswordExpires') 
//       .lean();

//     res.status(200).json({ success: true, data: staff });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };
// ─── GET STAFF BY BRANCH ID ──────────────────────────────────────────────
exports.getStaffByBranch = async (req, res) => {
  try {
    const branchId = req.params.branchId;
    const userRole = (req.user.role || 'STAFF').toUpperCase(); 
    const { search, role: filterRole } = req.query; 

    let query = {};

    // 🚀 THE FIX: If branchId is NOT 'all', filter by it. If it IS 'all', skip this to show everyone!
    if (branchId !== 'all') {
      query.branchId = branchId;
    }

    // 🔒 Security: Regular Managers and Staff can only see their OWN branch, and only ACTIVE staff.
    if (userRole !== 'ADMIN' && userRole !== 'OWNER') {
      query.isActive = true; 
      query.branchId = req.user.branchId; 
    }

    if (filterRole) query.role = filterRole.toUpperCase();
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const staff = await User.find(query)
      .select('-password -accessibleRoutes -resetPasswordToken -resetPasswordExpires') 
      .lean();

    res.status(200).json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};// 2. ADD THIS BRAND NEW FUNCTION AT THE BOTTOM
exports.toggleStaffStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Staff not found' });

    // Prevent Admin from locking themselves out!
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own account!' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({ success: true, message: `Staff login access ${user.isActive ? 'Restored' : 'Revoked'}!`, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ─── UPDATE USER DETAILS ─────────────────────────────────────────────────
exports.updateUser = async (req, res) => {
  try {
    // 🔒 Security: Prevent updating password through this route
    const updateData = { ...req.body };
    delete updateData.password; 

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updateData }, //
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' }); //
    }

    res.status(200).json({ success: true, message: 'User updated successfully', data: user }); //
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }

};
exports.updateStaff = async (req, res) => {
  try {
    const { branchId, role } = req.body;
    
    // Find the user and update their branch and role
    const user = await User.findByIdAndUpdate(
      req.params.id, 
      { branchId, role }, 
      { new: true }
    );

    if (!user) return res.status(404).json({ success: false, message: 'Staff not found' });

    res.status(200).json({ success: true, message: 'Staff transferred successfully', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
exports.getStaffDashboardStats = async (req, res) => {
  try {
    const staffId = req.user._id; 
    const today = new Date().toISOString().split('T')[0];

    // 🚀 FIXED: Populate 'services' array instead of 'serviceId'
    const todayVisits = await Visit.find({
      assignedStaffId: staffId,
      status: 'completed',
    }).populate('services', 'name price').lean();

    // 🚀 FIXED: Calculate revenue based on the final price of the multiple services
    const personalRevenue = todayVisits.reduce((total, visit) => {
      let basePrice = 0;
      if (visit.services && Array.isArray(visit.services)) {
        visit.services.forEach(s => basePrice += (s.price || 0));
      }
      const finalPrice = visit.finalPrice ?? basePrice;
      return total + finalPrice;
    }, 0);

    const todayAttendance = await Attendance.findOne({
      userId: staffId,
      date: today
    }).lean();

    let isClockedIn = false;
    if (todayAttendance && todayAttendance.sessions && todayAttendance.sessions.length > 0) {
      const lastSession = todayAttendance.sessions[todayAttendance.sessions.length - 1];
      isClockedIn = !lastSession.clockOutAt; 
    }

    res.status(200).json({
      success: true,
      data: {
        personalRevenue,
        jobsCompleted: todayVisits.length,
        isClockedIn,
        totalMinutesWorked: todayAttendance ? todayAttendance.totalMinutes : 0
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAdminDashboardStats = async (req, res) => {
  try {
    const filter = req.query.filter || 'today';
    const now = new Date();
    
    // 1. Stats Filter (Revenue/Visitors)
    let statsStartDate = new Date();
    let statsEndDate = new Date();
    
    if (filter === 'today') {
      statsStartDate.setHours(0, 0, 0, 0);
      statsEndDate.setHours(23, 59, 59, 999);
    } else if (filter === 'week') {
      statsStartDate.setDate(now.getDate() - 6);
      statsStartDate.setHours(0, 0, 0, 0);
    } else if (filter === 'month') {
      statsStartDate.setDate(now.getDate() - 29);
      statsStartDate.setHours(0, 0, 0, 0);
    }

    // 2. Fetch Stats Data
    const statVisits = await Visit.find({
      status: 'completed',
      endTime: { $gte: statsStartDate, $lte: statsEndDate } 
    }).populate('services', 'name price').populate('branchId', 'name').lean();

    // 3. FETCH DATA SEPARATELY FOR 7-DAY CHART (Always 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const chartVisits = await Visit.find({
      status: 'completed',
      endTime: { $gte: sevenDaysAgo }
    }).populate('services', 'name price').lean();

    // 4. Calculate Chart Data (Always 7 days)
    let chartValues = Array(7).fill(0.0);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let chartLabels = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      chartLabels.push(days[d.getDay()]);
    }

    chartVisits.forEach(visit => {
      let basePrice = visit.services.reduce((sum, s) => sum + (s.price || 0), 0);
      const visitDate = new Date(visit.endTime);
      const diffTime = now.setHours(0,0,0,0) - visitDate.setHours(0,0,0,0);
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      const chartIndex = 6 - diffDays;
      if (chartIndex >= 0 && chartIndex < 7) {
        chartValues[chartIndex] += (visit.finalPrice ?? basePrice);
      }
    });

    // 5. Calculate Revenue Stats
    let totalRevenue = statVisits.reduce((sum, v) => sum + (v.finalPrice ?? v.services.reduce((sSum, s) => sSum + (s.price || 0), 0)), 0);
    let serviceCounts = {};
    let branchRevenuesMap = {};
    statVisits.forEach(v => {
      v.services.forEach(s => serviceCounts[s.name] = (serviceCounts[s.name] || 0) + 1);
      branchRevenuesMap[v.branchId?.name || 'Unknown'] = (branchRevenuesMap[v.branchId?.name || 'Unknown'] || 0) + (v.finalPrice ?? 0);
    });

    res.status(200).json({
      success: true,
      data: {
        dailyRevenue: totalRevenue,
        todayVisitors: statVisits.length,
        allBranchVisitors: statVisits.length,
        mostUsedService: Object.keys(serviceCounts).length > 0 ? Object.keys(serviceCounts).reduce((a, b) => serviceCounts[a] > serviceCounts[b] ? a : b) : 'None',
        branchRevenues: Object.keys(branchRevenuesMap).map(n => ({ name: n, revenue: branchRevenuesMap[n] })),
        chartValues, 
        chartLabels
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ─── 1. SET SALARY OR ISSUE NEW LOAN ───
exports.updateFinancials = async (req, res) => {
  try {
    const { salary, newLoanAmount } = req.body;
    const user = await User.findById(req.params.id);
    
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Update Salary if provided
    if (salary !== undefined) user.salary = salary;

    // Issue a completely NEW loan
    if (newLoanAmount !== undefined && newLoanAmount > 0) {
      if (user.loan.status === 'ACTIVE') {
        return res.status(400).json({ success: false, message: 'Staff already has an active loan. Clear it first or use the adjustment tool.' });
      }

      user.loan.principalAmount = newLoanAmount;
      user.loan.remainingAmount = newLoanAmount;
      user.loan.dateTaken = new Date();
      user.loan.repayments = []; // Reset history for new loan
      user.loan.status = 'ACTIVE';
      
      // Slight dip in trust score when a new loan is taken (like a hard inquiry)
      user.loan.trustScore = Math.max(300, user.loan.trustScore - 15); 
    } else if (newLoanAmount === 0) {
      // Manual Admin Override to instantly wipe a loan
      user.loan.principalAmount = 0;
      user.loan.remainingAmount = 0;
      user.loan.status = 'NONE';
      user.loan.repayments = [];
    }

    await user.save();
    res.status(200).json({ success: true, message: 'Financials updated', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── 2. LOG A PARTIAL REPAYMENT & UPDATE TRUST SCORE ───
exports.repayLoan = async (req, res) => {
  try {
    const { amount, note } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.loan.status !== 'ACTIVE' || user.loan.remainingAmount <= 0) {
      return res.status(400).json({ success: false, message: 'No active loan to repay.' });
    }
    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'Repayment amount must be greater than zero.' });
    }
    if (amount > user.loan.remainingAmount) {
      return res.status(400).json({ success: false, message: `Amount exceeds remaining debt of ₹${user.loan.remainingAmount}` });
    }

    // 1. Deduct the amount
    user.loan.remainingAmount -= amount;

    // 2. Log the transaction
    user.loan.repayments.push({
      amount,
      date: new Date(),
      note: note || 'Monthly Salary Deduction'
    });

    // 3. Trust Score Math (Like CIBIL)
    // Making a payment adds points (+10)
    user.loan.trustScore = Math.min(900, user.loan.trustScore + 10); 

    // 4. Check if fully paid off
    if (user.loan.remainingAmount === 0) {
      user.loan.status = 'CLEARED';
      // Huge bonus for clearing debt (+40 points)
      user.loan.trustScore = Math.min(900, user.loan.trustScore + 40); 
    }

    await user.save();
    res.status(200).json({ success: true, message: 'Repayment logged successfully', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};// ─── 3. DELETE A REPAYMENT (UNDO) ───
exports.deleteRepayment = async (req, res) => {
  try {
    const { id: userId, repaymentId } = req.params;
    const user = await User.findById(userId);

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Find the specific repayment
    const repaymentIndex = user.loan.repayments.findIndex(r => r._id.toString() === repaymentId);
    if (repaymentIndex === -1) {
      return res.status(404).json({ success: false, message: 'Repayment record not found' });
    }

    const repaymentAmount = user.loan.repayments[repaymentIndex].amount;

    // 1. Add the amount back to the remaining debt
    user.loan.remainingAmount += repaymentAmount;

    // 2. Revert Trust Score Math
    if (user.loan.status === 'CLEARED') {
      user.loan.status = 'ACTIVE';
      // Undo the +40 "Cleared" bonus
      user.loan.trustScore = Math.max(300, user.loan.trustScore - 40); 
    }
    // Undo the +10 "Payment Made" bonus
    user.loan.trustScore = Math.max(300, user.loan.trustScore - 10);

    // 3. Remove the repayment from the ledger array
    user.loan.repayments.splice(repaymentIndex, 1);

    await user.save();
    res.status(200).json({ success: true, message: 'Repayment undone successfully', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};