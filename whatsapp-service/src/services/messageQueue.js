import { Message } from '../models/Message.js';
import { MessageLog } from '../models/MessageLog.js';
import { Contact } from '../models/Contact.js';
import { 
  sendTextMessage, 
  sendImageMessage, 
  sendVoiceNote, 
  sendLink,
  isServicePaused,
  pauseService,
  getConnectionStatus
} from './whatsappService.js';
import { logger } from '../utils/logger.js';

const MESSAGE_DELAY_MS = parseInt(process.env.MESSAGE_DELAY_MS) || 3000;
const BATCH_SIZE = parseInt(process.env.BATCH_SIZE) || 10;
const BATCH_DELAY_MS = parseInt(process.env.BATCH_DELAY_MS) || 60000;
const MAX_RETRIES = parseInt(process.env.MAX_RETRIES) || 3;

let isProcessing = false;

export function startMessageQueue() {
  // Check for scheduled messages every minute
  setInterval(checkScheduledMessages, 60000);
  
  // Process queue every 5 seconds
  setInterval(processQueue, 5000);
  
  logger.info('Message queue processor started');
}

async function checkScheduledMessages() {
  try {
    const now = new Date();
    
    // Find messages that are scheduled and due
    const dueMessages = await Message.find({
      status: 'scheduled',
      scheduledFor: { $lte: now }
    });

    for (const message of dueMessages) {
      message.status = 'processing';
      message.startedAt = new Date();
      await message.save();
      
      logger.info(`Starting scheduled message: ${message._id}`);
      await prepareMessageForSending(message);
    }
  } catch (error) {
    logger.error('Error checking scheduled messages:', error);
  }
}

async function prepareMessageForSending(message) {
  try {
    let contacts;

    // Get target contacts
    if (message.targetContacts && message.targetContacts.length > 0) {
      contacts = await Contact.find({
        _id: { $in: message.targetContacts },
        optedIn: true
      });
    } else if (message.targetTags && message.targetTags.length > 0) {
      contacts = await Contact.find({
        tags: { $in: message.targetTags },
        optedIn: true,
        ...(message.language !== 'both' && { language: message.language })
      });
    } else {
      // All opted-in contacts for the language
      contacts = await Contact.find({
        optedIn: true,
        ...(message.language !== 'both' && { language: message.language })
      });
    }

    message.totalRecipients = contacts.length;
    await message.save();

    // Create message logs for each contact
    for (const contact of contacts) {
      await MessageLog.create({
        messageId: message._id,
        contactId: contact._id,
        phone: contact.phone,
        status: 'pending'
      });
    }

    logger.info(`Prepared ${contacts.length} recipients for message ${message._id}`);
  } catch (error) {
    logger.error('Error preparing message:', error);
    message.status = 'failed';
    message.error = error.message;
    await message.save();
  }
}

async function processQueue() {
  if (isProcessing || isServicePaused()) {
    return;
  }

  const { status } = getConnectionStatus();
  if (status !== 'connected') {
    return;
  }

  isProcessing = true;

  try {
    // Get messages that are processing
    const activeMessages = await Message.find({ status: 'processing' });

    for (const message of activeMessages) {
      await processMessageBatch(message);
    }
  } catch (error) {
    logger.error('Error in queue processor:', error);
  } finally {
    isProcessing = false;
  }
}

async function processMessageBatch(message) {
  try {
    // Get pending logs for this message
    const pendingLogs = await MessageLog.find({
      messageId: message._id,
      status: 'pending',
      retryCount: { $lt: MAX_RETRIES }
    }).limit(BATCH_SIZE);

    if (pendingLogs.length === 0) {
      // Check if all done
      const remaining = await MessageLog.countDocuments({
        messageId: message._id,
        status: 'pending'
      });

      if (remaining === 0) {
        message.status = 'completed';
        message.completedAt = new Date();
        await message.save();
        logger.info(`Message ${message._id} completed`);
      }
      return;
    }

    let errorCount = 0;

    for (const log of pendingLogs) {
      try {
        // Check if service paused
        if (isServicePaused()) {
          logger.warn('Service paused, stopping batch');
          return;
        }

        await sendSingleMessage(message, log);
        
        log.status = 'sent';
        log.sentAt = new Date();
        await log.save();

        message.sentCount += 1;
        await message.save();

        // Update contact
        await Contact.findByIdAndUpdate(log.contactId, {
          lastMessageAt: new Date(),
          $inc: { messageCount: 1 }
        });

        // Delay between messages
        await sleep(MESSAGE_DELAY_MS);

      } catch (error) {
        errorCount++;
        log.status = 'failed';
        log.error = error.message;
        log.retryCount += 1;
        
        if (log.retryCount < MAX_RETRIES) {
          log.status = 'pending'; // Will retry
        }
        
        await log.save();
        
        message.failedCount += 1;
        await message.save();

        logger.error(`Failed to send to ${log.phone}:`, error.message);

        // If too many errors, pause
        if (errorCount >= 5) {
          pauseService('Too many consecutive errors');
          message.status = 'paused';
          message.error = 'Paused due to multiple errors';
          await message.save();
          return;
        }
      }
    }

    // Delay between batches
    logger.info(`Batch complete. Waiting ${BATCH_DELAY_MS / 1000}s before next batch...`);
    await sleep(BATCH_DELAY_MS);

  } catch (error) {
    logger.error('Error processing batch:', error);
    pauseService(`Batch error: ${error.message}`);
  }
}

async function sendSingleMessage(message, log) {
  const phone = log.phone;
  
  switch (message.type) {
    case 'text':
      return sendTextMessage(phone, message.content);
    
    case 'image':
      return sendImageMessage(phone, message.mediaPath, message.content);
    
    case 'voice':
      return sendVoiceNote(phone, message.mediaPath);
    
    case 'link':
      // Extract URL from content (expected format: "text|||url")
      const [text, url] = message.content.split('|||');
      return sendLink(phone, text, url);
    
    default:
      return sendTextMessage(phone, message.content);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Manual trigger for immediate sending
export async function sendMessageNow(messageId) {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new Error('Message not found');
  }

  message.status = 'processing';
  message.startedAt = new Date();
  await message.save();

  await prepareMessageForSending(message);
  
  return { success: true, message: 'Message queued for sending' };
}

// Pause a specific message
export async function pauseMessage(messageId) {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new Error('Message not found');
  }

  message.status = 'paused';
  await message.save();
  
  return { success: true };
}

// Resume a paused message
export async function resumeMessage(messageId) {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new Error('Message not found');
  }

  message.status = 'processing';
  await message.save();
  
  return { success: true };
}
