require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const mongoose  = require('mongoose');
const path      = require('path');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));
app.use(express.json());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth',         require('./routes/authRoutes'));
app.use('/api/visitors',     require('./routes/visitorRoutes'));
app.use('/api/passes',       require('./routes/passRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/logs',         require('./routes/checkLogRoutes'));
app.use('/api/reports',      require('./routes/reportRoutes'));

app.get('/api/test', (_req, res) => res.json({ message: 'Server is running!' }));

const PORT = process.env.PORT || 4000;

mongoose.connect(process.env.MONGO_URI).then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port http://localhost:${PORT} and connected to MongoDB`);
  })
}).catch((error) => {
  console.error("Error connecting to MongoDB:", error);
});