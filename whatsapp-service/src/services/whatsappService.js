import pkg from 'whatsapp-web.js';
const { Client, LocalAuth, MessageMedia } = pkg;
import qrcode from 'qrcode';
import qrcodeTerminal from 'qrcode-terminal';
import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger.js';
import { handleIncomingMessage } from './unsubscribeHandler.js';

let client = null;
let qrCodeData = null;
let connectionStatus = 'disconnected';
let isPaused = false;

export function getClient() {
  return client;
}

export function getConnectionStatus() {
  return {
    status: connectionStatus,
    isPaused,
    qrAvailable: !!qrCodeData
  };
}

export function getQRCode() {
  return qrCodeData;
}

export function pauseService(reason = 'Manual pause') {
  isPaused = true;
  logger.warn(`WhatsApp service paused: ${reason}`);
}

export function resumeService() {
  isPaused = false;
  logger.info('WhatsApp service resumed');
}

export function isServicePaused() {
  return isPaused;
}

export async function initializeWhatsApp() {
  const sessionPath = process.env.SESSION_DATA_PATH || './session-data';
  
  // Ensure session directory exists
  if (!fs.existsSync(sessionPath)) {
    fs.mkdirSync(sessionPath, { recursive: true });
  }

  client = new Client({
    authStrategy: new LocalAuth({
      dataPath: sessionPath
    }),
    puppeteer: {
      headless: process.env.HEADLESS_BROWSER !== 'false',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ],
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined
    }
  });

  // QR Code event
  client.on('qr', async (qr) => {
    connectionStatus = 'awaiting_qr';
    qrCodeData = await qrcode.toDataURL(qr);
    
    // Also show in terminal for local development
    qrcodeTerminal.generate(qr, { small: true });
    logger.info('QR Code generated - scan with WhatsApp');
  });

  // Ready event
  client.on('ready', () => {
    connectionStatus = 'connected';
    qrCodeData = null;
    isPaused = false;
    logger.info('WhatsApp client is ready!');
  });

  // Authenticated event
  client.on('authenticated', () => {
    connectionStatus = 'authenticated';
    logger.info('WhatsApp authenticated successfully');
  });

  // Authentication failure
  client.on('auth_failure', (msg) => {
    connectionStatus = 'auth_failed';
    pauseService('Authentication failed');
    logger.error('WhatsApp authentication failed:', msg);
  });

  // Disconnected event
  client.on('disconnected', (reason) => {
    connectionStatus = 'disconnected';
    pauseService(`Disconnected: ${reason}`);
    logger.warn('WhatsApp disconnected:', reason);
  });

  // Handle incoming messages (for STOP command)
  client.on('message', async (msg) => {
    try {
      await handleIncomingMessage(msg);
    } catch (error) {
      logger.error('Error handling incoming message:', error);
    }
  });

  // Initialize client
  await client.initialize();
}

export async function sendTextMessage(phone, text) {
  if (!client || connectionStatus !== 'connected') {
    throw new Error('WhatsApp not connected');
  }

  if (isPaused) {
    throw new Error('Service is paused');
  }

  // Format phone number for WhatsApp
  const chatId = formatPhoneForWhatsApp(phone);
  
  try {
    const result = await client.sendMessage(chatId, text);
    logger.info(`Message sent to ${phone}`);
    return result;
  } catch (error) {
    logger.error(`Failed to send message to ${phone}:`, error);
    throw error;
  }
}

export async function sendImageMessage(phone, imagePath, caption = '') {
  if (!client || connectionStatus !== 'connected') {
    throw new Error('WhatsApp not connected');
  }

  if (isPaused) {
    throw new Error('Service is paused');
  }

  const chatId = formatPhoneForWhatsApp(phone);
  
  try {
    const media = MessageMedia.fromFilePath(imagePath);
    const result = await client.sendMessage(chatId, media, { caption });
    logger.info(`Image sent to ${phone}`);
    return result;
  } catch (error) {
    logger.error(`Failed to send image to ${phone}:`, error);
    throw error;
  }
}

export async function sendVoiceNote(phone, audioPath) {
  if (!client || connectionStatus !== 'connected') {
    throw new Error('WhatsApp not connected');
  }

  if (isPaused) {
    throw new Error('Service is paused');
  }

  const chatId = formatPhoneForWhatsApp(phone);
  
  try {
    const media = MessageMedia.fromFilePath(audioPath);
    const result = await client.sendMessage(chatId, media, { sendAudioAsVoice: true });
    logger.info(`Voice note sent to ${phone}`);
    return result;
  } catch (error) {
    logger.error(`Failed to send voice note to ${phone}:`, error);
    throw error;
  }
}

export async function sendLink(phone, text, linkUrl) {
  // WhatsApp auto-generates link preview
  const messageWithLink = `${text}\n\n${linkUrl}`;
  return sendTextMessage(phone, messageWithLink);
}

function formatPhoneForWhatsApp(phone) {
  // Remove + and format as WhatsApp expects
  let formatted = phone.replace(/\+/g, '');
  
  // WhatsApp format: number@c.us
  return `${formatted}@c.us`;
}

export async function checkNumberExists(phone) {
  if (!client || connectionStatus !== 'connected') {
    return false;
  }

  try {
    const chatId = formatPhoneForWhatsApp(phone);
    const isRegistered = await client.isRegisteredUser(chatId);
    return isRegistered;
  } catch (error) {
    logger.error(`Error checking if ${phone} exists:`, error);
    return false;
  }
}

export async function logout() {
  if (client) {
    await client.logout();
    connectionStatus = 'disconnected';
    qrCodeData = null;
    logger.info('WhatsApp logged out');
  }
}
