import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['text', 'image', 'voice', 'link', 'document'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  mediaPath: {
    type: String,
    default: null
  },
  language: {
    type: String,
    enum: ['en', 'ta', 'both'],
    default: 'both'
  },
  templateName: {
    type: String,
    default: null
  },
  // For scheduled messages
  scheduledFor: {
    type: Date,
    default: null
  },
  // Target audience
  targetTags: [{
    type: String
  }],
  targetContacts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact'
  }],
  // Status tracking
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'processing', 'completed', 'paused', 'failed'],
    default: 'draft'
  },
  // Statistics
  totalRecipients: {
    type: Number,
    default: 0
  },
  sentCount: {
    type: Number,
    default: 0
  },
  failedCount: {
    type: Number,
    default: 0
  },
  // Metadata
  createdBy: {
    type: String,
    default: 'admin'
  },
  startedAt: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  error: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

messageSchema.index({ status: 1, scheduledFor: 1 });
messageSchema.index({ createdAt: -1 });

export const Message = mongoose.model('Message', messageSchema);
