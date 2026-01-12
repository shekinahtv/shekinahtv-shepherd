// Phone number validation
export function validatePhone(phone) {
  if (!phone) return { valid: false, error: 'Phone number is required' };
  
  // Remove all non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, '');
  
  // Check minimum length (10 digits for local, 11+ for international)
  if (cleaned.replace('+', '').length < 10) {
    return { valid: false, error: 'Phone number too short' };
  }
  
  if (cleaned.replace('+', '').length > 15) {
    return { valid: false, error: 'Phone number too long' };
  }
  
  return { valid: true, phone: cleaned };
}

// Message content validation
export function validateMessageContent(content, type) {
  if (!content || content.trim().length === 0) {
    return { valid: false, error: 'Message content is required' };
  }
  
  // WhatsApp message limits
  const MAX_TEXT_LENGTH = 65536;
  
  if (content.length > MAX_TEXT_LENGTH) {
    return { valid: false, error: `Message too long. Maximum ${MAX_TEXT_LENGTH} characters` };
  }
  
  if (type === 'link') {
    // Check for URL in content
    const urlRegex = /(https?:\/\/[^\s]+)/;
    if (!urlRegex.test(content)) {
      return { valid: false, error: 'Link type messages must contain a URL' };
    }
  }
  
  return { valid: true };
}

// Language validation
export function validateLanguage(language) {
  const validLanguages = ['en', 'ta', 'both'];
  if (!validLanguages.includes(language)) {
    return { valid: false, error: `Invalid language. Must be one of: ${validLanguages.join(', ')}` };
  }
  return { valid: true };
}

// Tags validation
export function validateTags(tags) {
  if (!Array.isArray(tags)) {
    return { valid: false, error: 'Tags must be an array' };
  }
  
  for (const tag of tags) {
    if (typeof tag !== 'string' || tag.trim().length === 0) {
      return { valid: false, error: 'Each tag must be a non-empty string' };
    }
    if (tag.length > 50) {
      return { valid: false, error: 'Tag names must be 50 characters or less' };
    }
  }
  
  return { valid: true };
}

// Scheduled time validation
export function validateScheduledTime(dateString) {
  if (!dateString) {
    return { valid: true, date: null }; // Optional
  }
  
  const date = new Date(dateString);
  
  if (isNaN(date.getTime())) {
    return { valid: false, error: 'Invalid date format' };
  }
  
  if (date < new Date()) {
    return { valid: false, error: 'Scheduled time must be in the future' };
  }
  
  return { valid: true, date };
}
