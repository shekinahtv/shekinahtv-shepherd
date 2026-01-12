import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Controllers
import * as contactController from '../controllers/contactController.js';
import * as messageController from '../controllers/messageController.js';
import * as whatsappController from '../controllers/whatsappController.js';

const router = express.Router();

// Ensure upload directories exist
const uploadDirs = ['./uploads', './media'];
uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Multer configuration for CSV uploads
const csvStorage = multer.diskStorage({
  destination: './uploads',
  filename: (req, file, cb) => {
    cb(null, `contacts-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const csvUpload = multer({
  storage: csvStorage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Multer configuration for media uploads
const mediaStorage = multer.diskStorage({
  destination: './media',
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const mediaUpload = multer({
  storage: mediaStorage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'audio/mpeg', 'audio/ogg', 'audio/wav'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
  limits: { fileSize: 16 * 1024 * 1024 } // 16MB limit
});

// API Info
router.get('/', (req, res) => {
  res.json({
    service: 'SHEKINAHTV WhatsApp Service API',
    version: '1.0.0',
    endpoints: {
      whatsapp: {
        'GET /api/whatsapp/status': 'Get connection status',
        'GET /api/whatsapp/qr': 'Get QR code for login',
        'POST /api/whatsapp/pause': 'Pause service',
        'POST /api/whatsapp/resume': 'Resume service',
        'POST /api/whatsapp/logout': 'Logout from WhatsApp',
        'POST /api/whatsapp/check-number': 'Check if number is registered'
      },
      contacts: {
        'GET /api/contacts': 'List contacts',
        'GET /api/contacts/:id': 'Get contact',
        'POST /api/contacts': 'Create contact',
        'PUT /api/contacts/:id': 'Update contact',
        'DELETE /api/contacts/:id': 'Delete contact',
        'POST /api/contacts/import': 'Import from CSV',
        'GET /api/contacts/tags': 'Get all tags',
        'GET /api/contacts/stats': 'Get statistics'
      },
      messages: {
        'GET /api/messages': 'List messages',
        'GET /api/messages/:id': 'Get message with logs',
        'POST /api/messages': 'Create message',
        'POST /api/messages/:id/send': 'Send immediately',
        'POST /api/messages/:id/pause': 'Pause sending',
        'POST /api/messages/:id/resume': 'Resume sending',
        'DELETE /api/messages/:id': 'Delete message',
        'GET /api/messages/stats': 'Get statistics',
        'GET /api/messages/logs': 'Get all logs'
      }
    }
  });
});

// ============ WhatsApp Routes ============
router.get('/whatsapp/status', whatsappController.getStatus);
router.get('/whatsapp/qr', whatsappController.getQR);
router.post('/whatsapp/pause', whatsappController.pause);
router.post('/whatsapp/resume', whatsappController.resume);
router.post('/whatsapp/logout', whatsappController.logoutHandler);
router.post('/whatsapp/check-number', whatsappController.checkNumber);

// ============ Contact Routes ============
router.get('/contacts', contactController.getContacts);
router.get('/contacts/tags', contactController.getTags);
router.get('/contacts/stats', contactController.getContactStats);
router.get('/contacts/:id', contactController.getContact);
router.post('/contacts', contactController.createContact);
router.put('/contacts/:id', contactController.updateContact);
router.delete('/contacts/:id', contactController.deleteContact);
router.post('/contacts/import', csvUpload.single('file'), contactController.importContacts);

// ============ Message Routes ============
router.get('/messages', messageController.getMessages);
router.get('/messages/stats', messageController.getMessageStats);
router.get('/messages/logs', messageController.getMessageLogs);
router.get('/messages/:id', messageController.getMessage);
router.post('/messages', mediaUpload.single('media'), messageController.createMessage);
router.post('/messages/:id/send', messageController.sendMessage);
router.post('/messages/:id/pause', messageController.pauseMessageHandler);
router.post('/messages/:id/resume', messageController.resumeMessageHandler);
router.delete('/messages/:id', messageController.deleteMessage);

export default router;
