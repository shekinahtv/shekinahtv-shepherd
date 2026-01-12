import { Message } from '../models/Message.js';
import { MessageLog } from '../models/MessageLog.js';
import { sendMessageNow, pauseMessage, resumeMessage } from '../services/messageQueue.js';
import { logger } from '../utils/logger.js';

// Get all messages with pagination
export async function getMessages(req, res) {
  try {
    const { page = 1, limit = 20, status } = req.query;
    
    const query = {};
    if (status) query.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [messages, total] = await Promise.all([
      Message.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Message.countDocuments(query)
    ]);

    res.json({
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Error getting messages:', error);
    res.status(500).json({ error: 'Failed to get messages' });
  }
}

// Get single message with logs
export async function getMessage(req, res) {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    const logs = await MessageLog.find({ messageId: message._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('contactId', 'name phone');

    res.json({ message, logs });
  } catch (error) {
    logger.error('Error getting message:', error);
    res.status(500).json({ error: 'Failed to get message' });
  }
}

// Create new message
export async function createMessage(req, res) {
  try {
    const {
      type,
      content,
      language,
      scheduledFor,
      targetTags,
      targetContacts,
      templateName
    } = req.body;

    const message = await Message.create({
      type,
      content,
      language: language || 'both',
      mediaPath: req.file?.path || null,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
      targetTags,
      targetContacts,
      templateName,
      status: scheduledFor ? 'scheduled' : 'draft'
    });

    res.status(201).json(message);
  } catch (error) {
    logger.error('Error creating message:', error);
    res.status(500).json({ error: 'Failed to create message' });
  }
}

// Send message immediately
export async function sendMessage(req, res) {
  try {
    const result = await sendMessageNow(req.params.id);
    res.json(result);
  } catch (error) {
    logger.error('Error sending message:', error);
    res.status(500).json({ error: error.message });
  }
}

// Pause message
export async function pauseMessageHandler(req, res) {
  try {
    await pauseMessage(req.params.id);
    res.json({ success: true });
  } catch (error) {
    logger.error('Error pausing message:', error);
    res.status(500).json({ error: error.message });
  }
}

// Resume message
export async function resumeMessageHandler(req, res) {
  try {
    await resumeMessage(req.params.id);
    res.json({ success: true });
  } catch (error) {
    logger.error('Error resuming message:', error);
    res.status(500).json({ error: error.message });
  }
}

// Delete message
export async function deleteMessage(req, res) {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // Only allow deletion of draft or failed messages
    if (!['draft', 'failed', 'completed'].includes(message.status)) {
      return res.status(400).json({ error: 'Cannot delete message in current status' });
    }

    await MessageLog.deleteMany({ messageId: message._id });
    await message.deleteOne();

    res.json({ success: true });
  } catch (error) {
    logger.error('Error deleting message:', error);
    res.status(500).json({ error: 'Failed to delete message' });
  }
}

// Get message statistics
export async function getMessageStats(req, res) {
  try {
    const [byStatus, recentActivity] = await Promise.all([
      Message.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      MessageLog.aggregate([
        {
          $match: {
            createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
          }
        },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              status: '$status'
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.date': 1 } }
      ])
    ]);

    const totalSent = await MessageLog.countDocuments({ status: 'sent' });
    const totalFailed = await MessageLog.countDocuments({ status: 'failed' });

    res.json({
      byStatus: byStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      totalSent,
      totalFailed,
      recentActivity
    });
  } catch (error) {
    logger.error('Error getting message stats:', error);
    res.status(500).json({ error: 'Failed to get statistics' });
  }
}

// Get message logs
export async function getMessageLogs(req, res) {
  try {
    const { page = 1, limit = 50, status, messageId } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (messageId) query.messageId = messageId;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [logs, total] = await Promise.all([
      MessageLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('contactId', 'name phone')
        .populate('messageId', 'type content'),
      MessageLog.countDocuments(query)
    ]);

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Error getting message logs:', error);
    res.status(500).json({ error: 'Failed to get logs' });
  }
}
