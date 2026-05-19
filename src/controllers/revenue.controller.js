const Visit = require('../models/Visit');

exports.getBranchRevenue = async (req, res) => {
  try {
    const { branchId } = req.params;
    const { startDate, endDate, serviceId, search } = req.query; 

    // 🚀 PAGINATION SETUP
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let query = { status: 'completed', isDeleted: { $ne: true } };
    
    if (branchId && branchId !== 'all') {
      query.branchId = branchId;
    }
    if (serviceId) query.services = serviceId; 
    
    if (startDate || endDate) {
      query.endTime = {};
      if (startDate) query.endTime.$gte = new Date(startDate);
      if (endDate) {
        let end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.endTime.$lte = end;
      }
    }

    // 🚀 DB SEARCH FIX: Look up customer IDs matching the search before paginating
    if (search) {
      const matchingVisitors = await mongoose.model('Visitor').find({ 
        name: { $regex: search, $options: 'i' } 
      }).select('_id');
      const visitorIds = matchingVisitors.map(v => v._id);
      
      // Filter visits by those matching customers
      query.visitorId = { $in: visitorIds };
    }

    // 1. Get Total Count
    const totalItems = await Visit.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    // 2. Fetch Paginated Data
    const completedVisits = await Visit.find(query)
      .populate('visitorId', 'name phone')
      .populate('services', 'name price') 
      .populate('assignedStaffId', 'name')
      .populate('branchId', 'name')
      .sort({ endTime: -1 })
      .skip(skip)
      .limit(limit) // 🚀 Restricts to specific page
      .lean();

    // 3. Format Data & Invoice Number
    const revenueData = completedVisits.map(visit => {
      let totalBasePrice = 0;
      let serviceNames = [];
      
      if (visit.services && Array.isArray(visit.services)) {
        visit.services.forEach(s => {
          totalBasePrice += (s.price || 0);
          if (s.name) serviceNames.push(s.name);
        });
      }

      const finalPrice = visit.finalPrice ?? totalBasePrice;
      const shortId = visit._id.toString().slice(-4).toUpperCase();

      return {
        id: visit._id.toString(),
        invoiceNumber: `IN${shortId}`, 
        date: visit.endTime,
        customerName: visit.visitorId?.name || 'Walk-In',
        serviceName: serviceNames.length > 0 ? serviceNames.join(', ') : 'Unknown Services',
        amount: finalPrice,
        paymentMethod: visit.paymentMethod || 'UPI', 
        branchName: visit.branchId?.name || 'Unknown Branch'
      };
    });

    res.status(200).json({ success: true, data: revenueData, totalPages, totalItems, currentPage: page });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};