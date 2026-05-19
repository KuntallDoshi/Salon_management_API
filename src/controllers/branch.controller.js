const Branch = require('../models/Branch');
const User = require('../models/User');
const BranchInventory = require('../models/BranchInventory'); // Ensure you have this model from the previous step

// ─── GET ALL ACTIVE BRANCHES ─────────────────────────────────────────────
exports.findAll = async (req, res) => {
  try {
    const branches = await Branch.find({ isActive: true }).lean();
    res.status(200).json({ success: true, message: 'Branches fetched successfully', data: branches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET BRANCH BY ID ────────────────────────────────────────────────────
exports.findById = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id).lean();
    
    if (!branch || !branch.isActive) {
      return res.status(404).json({ success: false, message: 'Branch not found' });
    }

    res.status(200).json({ success: true, message: 'Branch fetched successfully', data: branch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── CREATE NEW BRANCH (Admin) ───────────────────────────────────────────
exports.create = async (req, res) => {
  try {
    const existing = await Branch.findOne({ name: req.body.name }).lean();
    if (existing) {
      return res.status(400).json({ success: false, message: 'Branch with this name already exists' });
    }

    const branch = await Branch.create(req.body);
    res.status(201).json({ success: true, message: 'Branch created successfully', data: branch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── UPDATE BRANCH (Admin) ───────────────────────────────────────────────
exports.update = async (req, res) => {
  try {
    const branch = await Branch.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' });

    res.status(200).json({ success: true, message: 'Branch updated successfully', data: branch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── DEACTIVATE BRANCH ───────────────────────────────────────────────────
exports.deactivate = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id).lean();
    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' });

    // Rule: cannot deactivate if active staff are assigned
    const activeUserCount = await User.countDocuments({ branchId: req.params.id, isActive: true });
    
    if (activeUserCount > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Cannot deactivate branch — it has ${activeUserCount} active staff member(s). Reassign or deactivate them first.` 
      });
    }

    await Branch.findByIdAndUpdate(req.params.id, { isActive: false });
    res.status(200).json({ success: true, message: 'Branch deactivated successfully', data: null });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── ACTIVATE BRANCH ─────────────────────────────────────────────────────
exports.activate = async (req, res) => {
  try {
    const branch = await Branch.findByIdAndUpdate(req.params.id, { isActive: true }, { new: true });
    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' });

    res.status(200).json({ success: true, message: 'Branch activated successfully', data: null });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── HARD DELETE BRANCH ──────────────────────────────────────────────────
exports.remove = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id).lean();
    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' });

    // Rule 1: No active users
    const activeUserCount = await User.countDocuments({ branchId: req.params.id, isActive: true });
    if (activeUserCount > 0) {
      return res.status(400).json({ success: false, message: `Cannot delete branch — it has ${activeUserCount} active staff member(s).` });
    }

    // Rule 2: No inventory records
    const inventoryCount = await BranchInventory.countDocuments({ branchId: req.params.id });
    if (inventoryCount > 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete branch — it has inventory records. Deactivate instead to preserve history.' });
    }

    await Branch.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Branch deleted successfully', data: null });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};