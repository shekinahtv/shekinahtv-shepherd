import { 
  getConnectionStatus, 
  getQRCode, 
  pauseService, 
  resumeService,
  logout,
  checkNumberExists
} from '../services/whatsappService.js';
import { logger } from '../utils/logger.js';

// Get WhatsApp connection status
export async function getStatus(req, res) {
  try {
    const status = getConnectionStatus();
    res.json(status);
  } catch (error) {
    logger.error('Error getting WhatsApp status:', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
}

// Get QR code for authentication
export async function getQR(req, res) {
  try {
    const qrCode = getQRCode();
    const status = getConnectionStatus();

    if (status.status === 'connected') {
      return res.json({ 
        connected: true, 
        message: 'WhatsApp is already connected' 
      });
    }

    if (!qrCode) {
      return res.json({ 
        connected: false, 
        qrCode: null,
        message: 'QR code not yet generated. Please wait...' 
      });
    }

    res.json({ 
      connected: false, 
      qrCode,
      message: 'Scan this QR code with WhatsApp' 
    });
  } catch (error) {
    logger.error('Error getting QR code:', error);
    res.status(500).json({ error: 'Failed to get QR code' });
  }
}

// Pause WhatsApp service
export async function pause(req, res) {
  try {
    const reason = req.body.reason || 'Manual pause from API';
    pauseService(reason);
    res.json({ success: true, message: 'Service paused' });
  } catch (error) {
    logger.error('Error pausing service:', error);
    res.status(500).json({ error: 'Failed to pause service' });
  }
}

// Resume WhatsApp service
export async function resume(req, res) {
  try {
    resumeService();
    res.json({ success: true, message: 'Service resumed' });
  } catch (error) {
    logger.error('Error resuming service:', error);
    res.status(500).json({ error: 'Failed to resume service' });
  }
}

// Logout from WhatsApp
export async function logoutHandler(req, res) {
  try {
    await logout();
    res.json({ success: true, message: 'Logged out from WhatsApp' });
  } catch (error) {
    logger.error('Error logging out:', error);
    res.status(500).json({ error: 'Failed to logout' });
  }
}

// Check if a number is registered on WhatsApp
export async function checkNumber(req, res) {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: 'Phone number required' });
    }

    const exists = await checkNumberExists(phone);
    res.json({ phone, registered: exists });
  } catch (error) {
    logger.error('Error checking number:', error);
    res.status(500).json({ error: 'Failed to check number' });
  }
}
