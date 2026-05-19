const mongoose = require('mongoose');

exports.wipeDatabase = async (req, res) => {
  try {
    const collections = mongoose.connection.collections;

    // Loop through every single collection in the database dynamically
    for (const key in collections) {
      const collection = collections[key];

      if (collection.name === 'users') {
        // 🚀 FOOLPROOF FIX: Delete everyone EXCEPT Admins and Owners
        await collection.deleteMany({ role: { $nin: ['ADMIN', 'OWNER'] } });
      } 
      else if (collection.name === 'branches') {
        // 🚀 Skip branches entirely (Preserves your map coordinates)
        console.log('Skipping branches collection...');
      } 
      else {
        // 💥 NUKE EVERYTHING ELSE (Services, Products, Visits, Visitors, Brands, Categories, Inventory)
        await collection.deleteMany({});
      }
    }

    res.status(200).json({ 
      success: true, 
      message: '💥 BOOM! Database wiped successfully! Clean slate ready. (Your Admin accounts and Branches were preserved)' 
    });

  } catch (error) {
    console.error("Wipe Database Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};