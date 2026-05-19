require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); 

// ─── IMPORT ALL MODELS ───
const Service = require('./models/Service'); 
const User = require('./models/User');
const Branch = require('./models/Branch');
// 🚀 FIXED: Added the missing model imports so it doesn't crash!
const Visit = require('./models/Visit');
const Visitor = require('./models/Visitor');
const Product = require('./models/Product');
const Attendance = require('./models/Attendance');
const Category = require('./models/Category'); // 🚀 Added Category Model

// ─── SALON MENU DATA FROM PDF ───
const servicesData = [
  // ==========================================
  // 🧔 MALE SERVICES
  // ==========================================
  { name: 'Hair-cut by Master Stylist', category: 'Haircut', genderCategory: 'Male', price: 600 },
  { name: 'Hair-cut by Senior Stylist', category: 'Haircut', genderCategory: 'Male', price: 450 },
  { name: 'Hair-cut by Assistant Stylist', category: 'Haircut', genderCategory: 'Male', price: 350 },
  { name: 'Hair-cut of Child (up to 15 yrs)', category: 'Haircut', genderCategory: 'Male', price: 250 },
  { name: 'Hair Wash with Styling', category: 'Haircut', genderCategory: 'Male', price: 200 },
  { name: 'Beard Trim/Shave', category: 'Grooming', genderCategory: 'Male', price: 100 },
  { name: 'Beard Spa with Trim', category: 'Grooming', genderCategory: 'Male', price: 599 },
  { name: 'Beard Wash with Trim', category: 'Grooming', genderCategory: 'Male', price: 150 },

  { name: 'Loreal Hair Spa', category: 'Hair Spa', genderCategory: 'Male', price: 900 },
  { name: 'Moroccan Hair Spa', category: 'Hair Spa', genderCategory: 'Male', price: 1100 },
  { name: 'Head Massage - Olive Oil', category: 'Hair Treatment', genderCategory: 'Male', price: 300 },
  { name: 'Head Massage - Coconut Oil', category: 'Hair Treatment', genderCategory: 'Male', price: 300 },
  { name: 'Head Massage - Aroma Oil', category: 'Hair Treatment', genderCategory: 'Male', price: 300 },
  { name: 'Head Massage with Shampoo', category: 'Hair Treatment', genderCategory: 'Male', price: 350 },
  { name: 'Dandruff Treatment', category: 'Hair Treatment', genderCategory: 'Male', price: 1000 },

  { name: 'Global Color - Majirel', category: 'Hair Color', genderCategory: 'Male', price: 500 },
  { name: 'Global Color - Inoa', category: 'Hair Color', genderCategory: 'Male', price: 700 },
  { name: 'Highlights - Majirel (Per Strip)', category: 'Hair Color', genderCategory: 'Male', price: 300 },
  { name: 'Highlights - Inoa (Per Strip)', category: 'Hair Color', genderCategory: 'Male', price: 400 },
  { name: 'Smoothing / Straightening / Rebonding', category: 'Hair Texture', genderCategory: 'Male', price: 2100 },
  { name: 'Keratin Treatment', category: 'Hair Texture', genderCategory: 'Male', price: 2800 },
  { name: 'Botox Treatment', category: 'Hair Texture', genderCategory: 'Male', price: 2600 },

  // ==========================================
  // 👩 FEMALE SERVICES
  // ==========================================
  { name: 'Hair-cut by Master Stylist', category: 'Haircut', genderCategory: 'Female', price: 1000 },
  { name: 'Hair-cut by Senior Stylist', category: 'Haircut', genderCategory: 'Female', price: 750 },
  { name: 'Hair-cut by Assistant Stylist', category: 'Haircut', genderCategory: 'Female', price: 550 },
  { name: 'Hair Wash with Mask - Upto Shoulder', category: 'Hair Wash', genderCategory: 'Female', price: 250 },
  { name: 'Hair Wash with Mask - Below Shoulder', category: 'Hair Wash', genderCategory: 'Female', price: 300 },
  { name: 'Hair Wash with Mask - Upto Waist', category: 'Hair Wash', genderCategory: 'Female', price: 350 },
  { name: 'Fringe by Master Stylist', category: 'Haircut', genderCategory: 'Female', price: 350 },
  
  { name: 'Blow Dry - Upto Shoulder', category: 'Styling', genderCategory: 'Female', price: 350 },
  { name: 'Blow Dry - Below Shoulder', category: 'Styling', genderCategory: 'Female', price: 450 },
  { name: 'Ironing - Upto Shoulder', category: 'Styling', genderCategory: 'Female', price: 600 },
  { name: 'Ironing - Below Shoulder', category: 'Styling', genderCategory: 'Female', price: 700 },
  { name: 'Iron Tongs/Curls - Below Shoulder', category: 'Styling', genderCategory: 'Female', price: 800 },

  { name: 'Loreal Spa - Upto Shoulder', category: 'Hair Spa', genderCategory: 'Female', price: 1100 },
  { name: 'Loreal Spa - Below Shoulder', category: 'Hair Spa', genderCategory: 'Female', price: 1350 },
  { name: 'Loreal Spa - Upto Waist', category: 'Hair Spa', genderCategory: 'Female', price: 1550 },

  { name: 'Moroccan Spa - Upto Shoulder', category: 'Hair Spa', genderCategory: 'Female', price: 1850 },
  { name: 'Moroccan Spa - Below Shoulder', category: 'Hair Spa', genderCategory: 'Female', price: 2200 },
  
  { name: 'Nano-plastia - Upto Shoulder', category: 'Hair Texture', genderCategory: 'Female', price: 10000 },
  { name: 'Kera Smooth - Upto Shoulder', category: 'Hair Texture', genderCategory: 'Female', price: 4500 },
  { name: 'Botox - Upto Shoulder', category: 'Hair Texture', genderCategory: 'Female', price: 5200 },
  { name: 'Keratin - Upto Shoulder', category: 'Hair Texture', genderCategory: 'Female', price: 6100 },

  // ==========================================
  // ⚧ UNISEX / SKIN / NAILS
  // ==========================================
  { name: 'Regular Wax - Upper Lip', category: 'Waxing', genderCategory: 'Female', price: 120 },
  { name: 'Regular Wax - Under Arms', category: 'Waxing', genderCategory: 'Female', price: 120 },
  { name: 'Regular Wax - Half Arms', category: 'Waxing', genderCategory: 'Female', price: 250 },
  { name: 'Regular Wax - Full Arms', category: 'Waxing', genderCategory: 'Female', price: 300 },
  { name: 'Regular Wax - Half Legs', category: 'Waxing', genderCategory: 'Female', price: 300 },
  { name: 'Regular Wax - Full Legs', category: 'Waxing', genderCategory: 'Female', price: 400 },
  { name: 'Regular Wax - Full Body', category: 'Waxing', genderCategory: 'Female', price: 1900 },

  { name: 'Rica Wax - Full Arms', category: 'Waxing', genderCategory: 'Female', price: 400 },
  { name: 'Rica Wax - Full Legs', category: 'Waxing', genderCategory: 'Female', price: 550 },
  { name: 'Rica Wax - Full Body', category: 'Waxing', genderCategory: 'Female', price: 2500 },

  { name: 'Clean & Clear - Oily/Acne Skin', category: 'Facial', genderCategory: 'Unisex', price: 850 },
  { name: 'O3+ Basic Facial', category: 'Facial', genderCategory: 'Unisex', price: 2100 },
  { name: 'O3+ Advance Facial', category: 'Facial', genderCategory: 'Unisex', price: 2900 },
  { name: 'O3+ Bridal Facial', category: 'Facial', genderCategory: 'Unisex', price: 4800 },
  { name: '03 D-tan', category: 'Facial', genderCategory: 'Unisex', price: 5500 },
  { name: 'Pearl Glow Facial', category: 'Facial', genderCategory: 'Unisex', price: 3300 },

  { name: 'Lotus Manicure', category: 'Mani/Pedi', genderCategory: 'Unisex', price: 800 },
  { name: 'Lotus Pedicure', category: 'Mani/Pedi', genderCategory: 'Unisex', price: 800 },
  { name: 'Aroma Mani-Pedi Combo', category: 'Mani/Pedi', genderCategory: 'Unisex', price: 2300 },
  { name: 'O3+ Manicure', category: 'Mani/Pedi', genderCategory: 'Unisex', price: 1200 },
  { name: 'Bombini Mani-Pedi Combo', category: 'Mani/Pedi', genderCategory: 'Unisex', price: 4000 },

  { name: 'Polish Apply - Hands & Feet', category: 'Nails', genderCategory: 'Female', price: 250 },
  { name: 'Matte Polish', category: 'Nails', genderCategory: 'Female', price: 400 },
  { name: 'Gel Polish', category: 'Nails', genderCategory: 'Female', price: 600 },
  { name: 'Chrome Mirror Shine Gel', category: 'Nails', genderCategory: 'Female', price: 1700 },
  { name: 'Acrygel Nail Extensions (Hand)', category: 'Nails', genderCategory: 'Female', price: 2500 },
  { name: 'Acrylic Nail Extensions (Hand)', category: 'Nails', genderCategory: 'Female', price: 2800 },
  { name: 'French Acrylic Nail Extensions', category: 'Nails', genderCategory: 'Female', price: 3500 },
  { name: 'Permanent Feet Acrylic Extensions', category: 'Nails', genderCategory: 'Female', price: 2000 }
];

// ─── SEED DATABASE FUNCTION ───
const seedDatabase = async () => {
  try {
    // 1. CONNECT TO MONGODB
    await mongoose.connect(process.env.MONGO_URI, {});
    console.log('✅ MongoDB Connected...');

    // 2. WIPE ALL EXISTING DATA
    console.log('🧹 Wiping old database records...');
    await Promise.all([
      User.deleteMany({}),
      Branch.deleteMany({}),
      Visit.deleteMany({}),
      Visitor.deleteMany({}),
      Service.deleteMany({}),
      Product.deleteMany({}),
      Attendance.deleteMany({}),
      Category.deleteMany({}) // 🚀 FIXED: Wipe old categories too
    ]);
    console.log('🗑️  All old data deleted.');

    // 3. CREATE THE NEW BRANCH WITH EXACT MAPS COORDINATES
    console.log('🏢 Creating "Nikol Amar Javan" Branch...');
    const mainBranch = await Branch.create({
      name: 'Nikol Amar Javan',
      address: 'Nikol Gam Rd, Ahmedabad, Gujarat', 
      city: 'Ahmedabad',
      latitude: 23.036572, 
      longitude: 72.675915
    });

    // 4. CREATE THE ADMIN USER
    console.log('👑 Creating Admin User...');
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash('admin123', salt); // Default password: admin123

    await User.create({
      name: 'Herik Admin',
      email: 'admin@heriksalon.com',
      phone: '9876543210',
      address: 'Ahmedabad',
      password: hashedPassword,
      role: 'ADMIN',
      branchId: mainBranch._id, 
      isActive: true,
      accessibleRoutes: ['Inventory', 'Visitors', 'System Management', 'Revenue'],
      salary: 0,
      loan: {
        principalAmount: 0,
        remainingAmount: 0,
        dateTaken: null,
        status: 'NONE',
        trustScore: 900,
        repayments: []
      }
    });

    // 🚀 5. EXTRACT UNIQUE CATEGORIES & SAVE TO DB
    console.log('📂 Seeding Unique Categories...');
    // Create a Set to automatically remove duplicate categories
    const uniqueCategoryNames = [...new Set(servicesData.map(s => s.category))];
    
    // Map them into Mongoose objects
    const categoryDocs = uniqueCategoryNames.map(name => ({
      name: name,
      description: `Auto-generated category for ${name}`
    }));
    
    // Save them to the Category collection
    await Category.insertMany(categoryDocs);
    console.log(`✅ ${categoryDocs.length} Categories seeded!`);

    // 🚀 6. SAVE ALL SERVICES TO DB
    console.log('✂️ Seeding Services Menu...');
    await Service.insertMany(servicesData);
    console.log(`✅ ${servicesData.length} Services seeded!`);

    console.log('🎉 Database seeded successfully!');
    process.exit(0); 

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1); 
  }
};

// Run the function
seedDatabase();