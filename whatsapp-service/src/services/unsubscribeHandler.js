import { Contact } from '../models/Contact.js';
import { logger } from '../utils/logger.js';

// Unsubscribe keywords in English and Tamil
const STOP_KEYWORDS = [
  'stop',
  'unsubscribe',
  'cancel',
  'quit',
  'நிறுத்து',      // Tamil: Stop
  'நிறுத்தவும்',   // Tamil: Please stop
  'வேண்டாம்'       // Tamil: Don't want
];

// Confirmation messages
const UNSUBSCRIBE_MESSAGES = {
  en: `✅ You have been unsubscribed from SHEKINAHTV messages.

If you wish to receive messages again, please reply with "START".

God bless you! 🙏`,
  
  ta: `✅ நீங்கள் SHEKINAHTV செய்திகளிலிருந்து விலக்கப்பட்டீர்கள்.

மீண்டும் செய்திகளைப் பெற விரும்பினால், "START" என்று பதிலளிக்கவும்.

கடவுள் உங்களை ஆசீர்வதிப்பாராக! 🙏`
};

const RESUBSCRIBE_MESSAGES = {
  en: `✅ Welcome back to SHEKINAHTV!

You will now receive our messages again.

"Feel the Presence of God" 🙏`,
  
  ta: `✅ SHEKINAHTV க்கு மீண்டும் வரவேற்கிறோம்!

நீங்கள் இப்போது எங்கள் செய்திகளைப் பெறுவீர்கள்.

"கடவுளின் பிரசன்னத்தை உணருங்கள்" 🙏`
};

const RESUBSCRIBE_KEYWORDS = [
  'start',
  'subscribe',
  'join',
  'தொடங்கு',       // Tamil: Start
  'சேர்'            // Tamil: Join
];

export async function handleIncomingMessage(msg) {
  const messageBody = msg.body.toLowerCase().trim();
  const from = msg.from.replace('@c.us', '');
  
  // Check for unsubscribe
  if (STOP_KEYWORDS.some(keyword => messageBody === keyword.toLowerCase())) {
    await handleUnsubscribe(from, msg);
    return;
  }

  // Check for resubscribe
  if (RESUBSCRIBE_KEYWORDS.some(keyword => messageBody === keyword.toLowerCase())) {
    await handleResubscribe(from, msg);
    return;
  }
}

async function handleUnsubscribe(phone, msg) {
  try {
    // Format phone with country code
    const formattedPhone = phone.startsWith('+') ? phone : '+' + phone;
    
    const contact = await Contact.findOne({ 
      phone: { $regex: phone.replace(/^\+/, '') }
    });

    if (contact) {
      contact.optedIn = false;
      contact.optedOutAt = new Date();
      await contact.save();

      // Send confirmation in contact's language
      const confirmMessage = UNSUBSCRIBE_MESSAGES[contact.language] || UNSUBSCRIBE_MESSAGES.en;
      await msg.reply(confirmMessage);
      
      logger.info(`Contact ${phone} unsubscribed`);
    } else {
      // Unknown contact, still acknowledge
      await msg.reply(UNSUBSCRIBE_MESSAGES.en);
      logger.info(`Unknown contact ${phone} requested unsubscribe`);
    }
  } catch (error) {
    logger.error('Error handling unsubscribe:', error);
  }
}

async function handleResubscribe(phone, msg) {
  try {
    const contact = await Contact.findOne({ 
      phone: { $regex: phone.replace(/^\+/, '') }
    });

    if (contact) {
      contact.optedIn = true;
      contact.optedInAt = new Date();
      contact.optedOutAt = null;
      await contact.save();

      const confirmMessage = RESUBSCRIBE_MESSAGES[contact.language] || RESUBSCRIBE_MESSAGES.en;
      await msg.reply(confirmMessage);
      
      logger.info(`Contact ${phone} resubscribed`);
    } else {
      // Create new contact
      await Contact.create({
        phone: '+' + phone,
        optedIn: true,
        source: 'whatsapp'
      });

      await msg.reply(RESUBSCRIBE_MESSAGES.en);
      logger.info(`New contact ${phone} subscribed via WhatsApp`);
    }
  } catch (error) {
    logger.error('Error handling resubscribe:', error);
  }
}
