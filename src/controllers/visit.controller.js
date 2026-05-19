const mongoose = require('mongoose');
const Visitor = require('../models/Visitor');
const Visit = require('../models/Visit');
const Service = require('../models/Service');
const User = require('../models/User'); 

exports.createWalkIn = async (req, res) => {
  try {
    let { visitorName, phone, gender, serviceIds, assignedStaffId, branchId } = req.body;
    
    if (!serviceIds || !Array.isArray(serviceIds) || serviceIds.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one service is required.' });
    }

    const targetBranchId = branchId || req.user.branchId;

    if (req.user.role === 'STAFF') {
      assignedStaffId = req.user._id.toString();
    } else if (!assignedStaffId) {
      return res.status(400).json({ success: false, message: 'Please select a staff member.' });
    }

    let visitor = await Visitor.findOne({ phone });
    if (!visitor) {
      visitor = await Visitor.create({ name: visitorName, phone, gender: gender || 'Male' });
    }

    const services = await Service.find({ _id: { $in: serviceIds } });
    if (services.length !== serviceIds.length) {
      return res.status(400).json({ success: false, message: 'One or more selected services do not exist.' });
    }

    await User.findByIdAndUpdate(assignedStaffId, { isBusy: true });

    const visit = await Visit.create({
      branchId: targetBranchId, 
      visitorId: visitor._id,
      services: serviceIds, 
      assignedStaffId,
      status: 'in_progress',
      startTime: new Date(),
    });
    
    const populatedVisit = await Visit.findById(visit._id)
      .populate('visitorId', 'name phone')
      .populate('services', 'name price') 
      .populate('assignedStaffId', 'name');

    res.status(201).json({ success: true, message: 'Walk-in added', data: populatedVisit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.searchVisitors = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(200).json({ success: true, data: [] });
    
    const regex = new RegExp(q, 'i');
    const visitors = await Visitor.find({ 
      $or: [{ name: regex }, { phone: regex }] 
    }).limit(10).lean();

    res.status(200).json({ success: true, data: visitors });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ─── COMPLETE SERVICE ────────────────────────────────────────────────────
exports.completeService = async (req, res) => {
  try {
    const discountPercent = req.body.discountPercent || 0; 
    const visitId = req.params.id;

    const visit = await Visit.findById(visitId).populate('services');
    if (!visit) return res.status(404).json({ success: false, message: 'Visit not found' });
    if (visit.status === 'completed') return res.status(400).json({ success: false, message: 'Service already completed' });

    let basePrice = 0;
    visit.services.forEach(service => basePrice += (service.price || 0));

    const discountAmount = (basePrice * discountPercent) / 100;
    const finalPrice = basePrice - discountAmount;

    // 🚀 FIXED: Save the Payment Method to the DB!
    visit.paymentMethod = req.body.paymentMethod || 'UPI'; 
    visit.status = 'completed';
    visit.endTime = new Date();
    visit.finalPrice = finalPrice;
    visit.discountPercent = discountPercent;
    await visit.save();

    if (visit.visitorId) await Visitor.findByIdAndUpdate(visit.visitorId, { $inc: { totalVisits: 1 } });
    if (visit.assignedStaffId) await User.findByIdAndUpdate(visit.assignedStaffId, { isBusy: false });

    res.status(200).json({ success: true, message: 'Service completed, bill generated', data: visit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET LIVE QUEUE (PAGINATED) ──────────────────────────────────────────
exports.getLiveQueue = async (req, res) => {
  try {
    const branchId = req.params.branchId;
    const { serviceId, staffId, status, minRevenue, maxRevenue } = req.query;
    const userRole = (req.user.role || 'STAFF').toUpperCase();

    // 🚀 PAGINATION SETUP
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let query = { isDeleted: { $ne: true } };

    if (branchId !== 'all') query.branchId = branchId;
    if (userRole === 'STAFF') query.assignedStaffId = req.user._id;
    else if (userRole === 'MANAGER') query.branchId = req.user.branchId;
    if (serviceId) query.services = serviceId; 
    if (staffId && userRole !== 'STAFF') query.assignedStaffId = staffId; 
    if (status) query.status = status;
    
    if (minRevenue || maxRevenue) {
      query.finalPrice = {};
      if (minRevenue) query.finalPrice.$gte = Number(minRevenue);
      if (maxRevenue) query.finalPrice.$lte = Number(maxRevenue);
    }

    // 1. Get Total Count for Frontend
    const totalItems = await Visit.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    // 2. Fetch ONLY the specific page data
    const allVisits = await Visit.find(query)
      .populate('visitorId', 'name phone')
      .populate('services', 'name price') 
      .populate('assignedStaffId', 'name')
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limit) // 🚀 Stops server from fetching everything!
      .lean();

    res.status(200).json({ success: true, data: allVisits, totalPages, totalItems, currentPage: page });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET STAFF PERFORMANCE (PAGINATED) ───────────────────────────────────
exports.getStaffPerformance = async (req, res) => {
  try {
    const staffId = req.params.staffId;
    
    // 🚀 PAGINATION SETUP
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    if (req.user.role === 'STAFF' && req.user._id.toString() !== staffId) {
      return res.status(403).json({ success: false, message: 'Access Denied: You can only view your own performance.' });
    }

    const query = { assignedStaffId: staffId, status: 'completed', isDeleted: { $ne: true } };

    const totalItems = await Visit.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    const completedVisits = await Visit.find(query)
      .populate('visitorId', 'name phone')
      .populate('services', 'name price') 
      .sort({ endTime: -1 })
      .skip(skip)
      .limit(limit) // 🚀 Only fetch this page's data
      .lean();
      
    res.status(200).json({ success: true, data: completedVisits, totalPages, totalItems, currentPage: page });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── EDIT VISIT (UPDATE TO HANDLE DISCOUNT) ───────────────────────────
exports.editVisit = async (req, res) => {
  try {
    const { visitorName, phone, serviceIds, assignedStaffId, paymentMethod, discountPercent } = req.body;
    const visitId = req.params.id;

    const visit = await Visit.findById(visitId);
    if (!visit) return res.status(404).json({ success: false, message: 'Visit not found' });

    const services = await Service.find({ _id: { $in: serviceIds } });
    if (services.length !== serviceIds.length) {
      return res.status(400).json({ success: false, message: 'Invalid services selected.' });
    }

    visit.services = serviceIds;

    // 🚀 THE FIX: Handle Discount updates!
    if (visit.status === 'completed') {
      let basePrice = 0;
      services.forEach(s => basePrice += (s.price || 0));
      
      const newDiscount = discountPercent !== undefined ? discountPercent : (visit.discountPercent || 0);
      const discountAmount = (basePrice * newDiscount) / 100;
      
      visit.finalPrice = basePrice - discountAmount;
      visit.discountPercent = newDiscount;
      
      if (paymentMethod) visit.paymentMethod = paymentMethod;
    } else {
      if (visit.assignedStaffId && visit.assignedStaffId.toString() !== assignedStaffId.toString()) {
        await User.findByIdAndUpdate(visit.assignedStaffId, { isBusy: false }); 
        await User.findByIdAndUpdate(assignedStaffId, { isBusy: true });        
      }
    }
    
    visit.assignedStaffId = assignedStaffId;
    await visit.save();

    if (visit.visitorId) {
      await Visitor.findByIdAndUpdate(visit.visitorId, { name: visitorName, phone: phone });
    }

    res.status(200).json({ success: true, message: 'Visit updated successfully' });
  } catch (error) {
    console.error("Edit Visit Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
exports.getVisitorByPhone = async (req, res) => {
  try {
    const visitor = await Visitor.findOne({ phone: req.params.phone }).lean();
    if (!visitor) return res.status(404).json({ success: false, message: 'Visitor not found' });
    res.status(200).json({ success: true, data: visitor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// ─── HARD DELETE VISIT (NO LOGS, PERMANENT REMOVAL) ──────────────────────────
exports.deleteVisit = async (req, res) => {
  try {
    const visit = await Visit.findById(req.params.id);
    if (!visit) return res.status(404).json({ success: false, message: 'Visit not found' });

    // 1. If the visit was still active/waiting, free up the assigned staff member
    if (visit.status === 'in_progress' || visit.status === 'waiting') {
      if (visit.assignedStaffId) {
        await User.findByIdAndUpdate(visit.assignedStaffId, { isBusy: false });
      }
    }

    // 2. If the visit was completed, reduce the customer's total visit count to keep stats accurate
    if (visit.status === 'completed' && visit.visitorId) {
      await Visitor.findByIdAndUpdate(visit.visitorId, { $inc: { totalVisits: -1 } });
    }

    // 3. 🚀 HARD DELETE: Completely erase the record from the database!
    await Visit.findByIdAndDelete(req.params.id);

    // No audit logs are saved.
    res.status(200).json({ success: true, message: 'Visit permanently deleted from database.' });
  } catch (error) {
    console.error("Hard Delete Visit Error:", error);
    res.status(500).json({ success: false, message: 'Server Error: ' + error.message });
  }
};
// ─── GET ALL CUSTOMERS & FULL VISIT HISTORY (API SEARCH ENABLED) ────────
exports.getAllCustomers = async (req, res) => {
  try {
    const { search } = req.query; // 🚀 NEW: Grabs the search term
    
    // 1. Filter visitors if search is provided
    let visitorQuery = {};
    if (search) {
      const regex = new RegExp(search, 'i');
      visitorQuery = { $or: [{ name: regex }, { phone: regex }] };
    }

    const visitors = await Visitor.find(visitorQuery).lean();
    
    if (visitors.length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    // 2. Extract IDs to only fetch visits for matched customers
    const visitorIds = visitors.map(v => v._id);

    const visits = await Visit.find({ 
      isDeleted: { $ne: true }, 
      status: 'completed',
      visitorId: { $in: visitorIds } // Only load relevant visits!
    })
      .populate('services', 'name price')
      .populate('assignedStaffId', 'name')
      .lean();

    // 3. Map visits to their respective customers
    const formattedCustomers = visitors.map(v => {
      const customerVisits = visits.filter(visit => 
        visit.visitorId && visit.visitorId.toString() === v._id.toString()
      );
      
      customerVisits.sort((a, b) => new Date(b.endTime || b.createdAt) - new Date(a.endTime || a.createdAt));
      const totalSpent = customerVisits.reduce((sum, visit) => sum + (visit.finalPrice || 0), 0);
      
      return {
        _id: v._id,
        name: v.name,
        phone: v.phone,
        gender: v.gender,
        totalVisits: customerVisits.length,
        totalSpent: totalSpent,
        lastVisitDate: customerVisits.length > 0 ? (customerVisits[0].endTime || customerVisits[0].createdAt) : v.createdAt,
        
        history: customerVisits.map(cv => ({
          date: cv.endTime || cv.createdAt,
          serviceCombo: cv.services.map(s => s.name).join(' + '), 
          price: cv.finalPrice,
          staffName: cv.assignedStaffId ? cv.assignedStaffId.name : 'Unknown Staff',
          paymentMethod: cv.paymentMethod || 'UPI'
        }))
      };
    });

    formattedCustomers.sort((a, b) => new Date(b.lastVisitDate) - new Date(a.lastVisitDate));

    res.status(200).json({ success: true, data: formattedCustomers });
  } catch (error) {
    console.error("Get Customers Error:", error);
    res.status(500).json({ success: false, message: 'Server Error: ' + error.message });
  }
};