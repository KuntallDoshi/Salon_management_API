const Service = require('../models/Service');

exports.createService = async (req, res) => {
  try {
    const service = await Service.create(req.body);
    res.status(201).json({ success: true, message: 'Service created', data: service });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET SERVICES (PAGINATED) ────────────────────────────────────────────
exports.getServices = async (req, res) => {
  try {
    const { gender, all, search, fetchAll } = req.query;
    
    // 🚀 PAGINATION SETUP
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 8; // Adjust to match frontend table rows
    const skip = (page - 1) * limit;

    const filter = { isArchived: false }; 

    if (all !== 'true') filter.isActive = true;
    if (gender) filter.genderCategory = { $in: [gender, 'Unisex'] };
    if (search) filter.name = { $regex: search, $options: 'i' }; 

    // 🚀 BYPASS: If frontend asks for ALL services (e.g., for a Dropdown list), skip pagination
    if (fetchAll === 'true') {
      const allServices = await Service.find(filter).sort({ category: 1, name: 1 }).lean();
      return res.status(200).json({ success: true, data: allServices, totalPages: 1, totalItems: allServices.length });
    }

    // 1. Get Total Count
    const totalItems = await Service.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / limit);

    // 2. Fetch Paginated Data
    const services = await Service.find(filter)
      .sort({ category: 1, name: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    res.status(200).json({ success: true, data: services, totalPages, totalItems, currentPage: page });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateService = async (req, res) => {
  try {
    const existingService = await Service.findById(req.params.id);
    if (!existingService) return res.status(404).json({ success: false, message: 'Service not found' });

    // 🚀 THE MAGIC TRICK: If the price is changed, we archive the old one and create a new one!
    if (req.body.price !== undefined && Number(req.body.price) !== existingService.price) {
      
      // 1. Hide the old service so history is preserved
      existingService.isArchived = true;
      existingService.isActive = false;
      await existingService.save();

      // 2. Create a brand new service for future walk-ins
      const newServiceData = {
        name: req.body.name || existingService.name,
        category: req.body.category || existingService.category,
        genderCategory: req.body.genderCategory || existingService.genderCategory,
        price: Number(req.body.price),
        durationMinutes: req.body.durationMinutes || existingService.durationMinutes,
        isActive: req.body.isActive !== undefined ? req.body.isActive : existingService.isActive,
      };

      const newService = await Service.create(newServiceData);
      return res.status(200).json({ success: true, message: 'Price updated (History preserved)', data: newService });
    }

    // If the price DID NOT change (e.g., just fixing a typo in the name), update normally
    const updatedService = await Service.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    res.status(200).json({ success: true, message: 'Service updated safely', data: updatedService });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.toggleServiceStatus = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });

    service.isActive = !service.isActive;
    await service.save();

    res.status(200).json({ 
      success: true, 
      message: `Service marked as ${service.isActive ? 'Active' : 'Inactive'}`, 
      data: service 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};