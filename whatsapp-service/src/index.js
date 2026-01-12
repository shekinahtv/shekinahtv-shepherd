import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDatabase } from './config/database.js';
import { initializeWhatsApp } from './services/whatsappService.js';
import { startMessageQueue } from './services/messageQueue.js';
import apiRoutes from './routes/api.js';
import { logger } from './utils/logger.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for media
app.use('/media', express.static('media'));

// API Routes
app.use('/api', apiRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'SHEKINAHTV WhatsApp Service',
    timestamp: new Date().toISOString()
  });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Startup
async function startServer() {
  try {
    // Connect to MongoDB
    await connectDatabase();
    logger.info('📦 Database connected');

    // Initialize WhatsApp client
    await initializeWhatsApp();
    logger.info('📱 WhatsApp service initialized');

    // Start message queue processor
    startMessageQueue();
    logger.info('📨 Message queue started');

    // Start Express server
    app.listen(PORT, () => {
      logger.info(`🚀 SHEKINAHTV WhatsApp Service running on port ${PORT}`);
      logger.info(`📖 API docs: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
