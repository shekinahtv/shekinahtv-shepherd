import { Contact } from '../models/Contact.js';
import { parse } from 'csv-parse';
import fs from 'fs';
import { logger } from '../utils/logger.js';

// Get all contacts with pagination and filters
export async function getContacts(req, res) {
  try {
    const {
      page = 1,
      limit = 50,
      search,
      language,
      tag,
      optedIn
    } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    if (language) {
      query.language = language;
    }

    if (tag) {
      query.tags = tag;
    }

    if (optedIn !== undefined) {
      query.optedIn = optedIn === 'true';
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [contacts, total] = await Promise.all([
      Contact.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Contact.countDocuments(query)
    ]);

    res.json({
      contacts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    logger.error('Error getting contacts:', error);
    res.status(500).json({ error: 'Failed to get contacts' });
  }
}

// Get single contact
export async function getContact(req, res) {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    res.json(contact);
  } catch (error) {
    logger.error('Error getting contact:', error);
    res.status(500).json({ error: 'Failed to get contact' });
  }
}

// Create contact
export async function createContact(req, res) {
  try {
    const { phone, name, language, tags, notes } = req.body;

    const existing = await Contact.findOne({ phone });
    if (existing) {
      return res.status(400).json({ error: 'Contact with this phone already exists' });
    }

    const contact = await Contact.create({
      phone,
      name,
      language: language || 'en',
      tags: tags || [],
      notes,
      source: 'manual'
    });

    res.status(201).json(contact);
  } catch (error) {
    logger.error('Error creating contact:', error);
    res.status(500).json({ error: 'Failed to create contact' });
  }
}

// Update contact
export async function updateContact(req, res) {
  try {
    const { name, language, tags, notes, optedIn } = req.body;
    
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    if (name !== undefined) contact.name = name;
    if (language !== undefined) contact.language = language;
    if (tags !== undefined) contact.tags = tags;
    if (notes !== undefined) contact.notes = notes;
    if (optedIn !== undefined) {
      contact.optedIn = optedIn;
      if (optedIn) {
        contact.optedInAt = new Date();
        contact.optedOutAt = null;
      } else {
        contact.optedOutAt = new Date();
      }
    }

    await contact.save();
    res.json(contact);
  } catch (error) {
    logger.error('Error updating contact:', error);
    res.status(500).json({ error: 'Failed to update contact' });
  }
}

// Delete contact
export async function deleteContact(req, res) {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    res.json({ success: true });
  } catch (error) {
    logger.error('Error deleting contact:', error);
    res.status(500).json({ error: 'Failed to delete contact' });
  }
}

// Import contacts from CSV
export async function importContacts(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const defaultLanguage = req.body.language || 'en';
    const defaultTags = req.body.tags ? req.body.tags.split(',').map(t => t.trim()) : [];

    const results = {
      imported: 0,
      skipped: 0,
      errors: []
    };

    const parser = fs.createReadStream(req.file.path).pipe(
      parse({
        columns: true,
        skip_empty_lines: true,
        trim: true
      })
    );

    const contacts = [];
    
    for await (const row of parser) {
      const phone = row.phone || row.Phone || row.PHONE || row.mobile || row.Mobile;
      const name = row.name || row.Name || row.NAME || '';
      const language = row.language || row.Language || defaultLanguage;
      const tags = row.tags ? row.tags.split(',').map(t => t.trim()) : defaultTags;

      if (!phone) {
        results.errors.push({ row, error: 'Missing phone number' });
        results.skipped++;
        continue;
      }

      contacts.push({
        phone,
        name,
        language,
        tags,
        source: 'csv',
        optedIn: true
      });
    }

    // Bulk insert with upsert
    for (const contact of contacts) {
      try {
        await Contact.findOneAndUpdate(
          { phone: contact.phone },
          { $setOnInsert: contact },
          { upsert: true, new: true }
        );
        results.imported++;
      } catch (error) {
        if (error.code === 11000) {
          results.skipped++;
        } else {
          results.errors.push({ phone: contact.phone, error: error.message });
        }
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      ...results
    });
  } catch (error) {
    logger.error('Error importing contacts:', error);
    res.status(500).json({ error: 'Failed to import contacts' });
  }
}

// Get all unique tags
export async function getTags(req, res) {
  try {
    const tags = await Contact.distinct('tags');
    res.json(tags.filter(t => t)); // Filter out empty strings
  } catch (error) {
    logger.error('Error getting tags:', error);
    res.status(500).json({ error: 'Failed to get tags' });
  }
}

// Get contact statistics
export async function getContactStats(req, res) {
  try {
    const [total, optedIn, byLanguage] = await Promise.all([
      Contact.countDocuments(),
      Contact.countDocuments({ optedIn: true }),
      Contact.aggregate([
        { $group: { _id: '$language', count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      total,
      optedIn,
      optedOut: total - optedIn,
      byLanguage: byLanguage.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    });
  } catch (error) {
    logger.error('Error getting contact stats:', error);
    res.status(500).json({ error: 'Failed to get statistics' });
  }
}
