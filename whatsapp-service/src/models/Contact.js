import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    default: ''
  },
  language: {
    type: String,
    enum: ['en', 'ta'],
    default: 'en'
  },
  tags: [{
    type: String
  }],
  optedIn: {
    type: Boolean,
    default: true
  },
  optedInAt: {
    type: Date,
    default: Date.now
  },
  optedOutAt: {
    type: Date,
    default: null
  },
  lastMessageAt: {
    type: Date,
    default: null
  },
  messageCount: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    default: ''
  },
  source: {
    type: String,
    enum: ['manual', 'csv', 'whatsapp'],
    default: 'manual'
  }
}, {
  timestamps: true
});

// Index for efficient queries
contactSchema.index({ optedIn: 1, language: 1 });
contactSchema.index({ tags: 1 });

// Format phone number before save
contactSchema.pre('save', function(next) {
  // Remove spaces, dashes, and ensure proper format
  this.phone = this.phone.replace(/[\s\-\(\)]/g, '');
  
  // Add country code if missing (default to India +91)
  if (!this.phone.startsWith('+')) {
    if (this.phone.startsWith('91') && this.phone.length === 12) {
      this.phone = '+' + this.phone;
    } else if (this.phone.length === 10) {
      this.phone = '+91' + this.phone;
    }
  }
  
  next();
});

export const Contact = mongoose.model('Contact', contactSchema);
