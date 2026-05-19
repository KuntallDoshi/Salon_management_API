const path = require('path');
// 🚀 PLESK FIX: Force dotenv to look in the root folder (one level up), not the src folder!
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet'); // 🚀 Security headers
const rateLimit = require('express-rate-limit'); // 🚀 DDoS protection
const connectDB = require('./config/db');

// 1. Import All Routes
const authRoutes = require('./routes/auth.routes');
const attendanceRoutes = require('./routes/attendance.routes');
const branchRoutes = require('./routes/branch.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const productRoutes = require('./routes/product.routes');
const userRoutes = require('./routes/user.routes.js');
const serviceRoutes = require('./routes/service.routes');
const visitRoutes = require('./routes/visit.routes');
const revenueRoutes = require('./routes/revenue.routes');
const systemRoutes = require('./routes/system.routes');
const { protect } = require('./middlewares/auth.middleware');
const catalogRoutes = require('./routes/catalog.routes');

const app = express();

// 2. Global Security & Middleware (🚀 PRODUCTION READY)
app.use(helmet()); // Adds invisible security headers to block common exploits

// Strict CORS: Only allow requests from your actual domain in production
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://herikfamilysalon.com', 'https://www.herikfamilysalon.com'] // Update this to your frontend domain!
    : '*', // Allow everything in local development
  credentials: true,
};
app.use(cors(corsOptions));

// Rate Limiting: Prevent Brute Force and DDoS Attacks
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per 15 minutes
  message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

app.use(express.json());

// 3. Connect to Database
connectDB();

// 4. Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/visits', visitRoutes);

app.use('/api/catalog', catalogRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/revenue', revenueRoutes);

// 5. Global Error Handler (Catches unhandled errors gracefully)
app.use((err, req, res, next) => {
  console.error('🔥 Server Error:', err.message);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong on the server!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 6. Start the Server
// 🚀 Plesk uses dynamic "Named Pipes" for ports, so process.env.PORT is critical here!
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 API Server running on port ${PORT}`);
});