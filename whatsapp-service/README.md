# SHEKINAHTV WhatsApp Automation Service
## "Feel the Presence of God"

A self-hosted, open-source WhatsApp automation service for Christian TV ministry outreach.

## Features

- 🔐 QR Code Authentication (WhatsApp Web)
- 📤 Batch message sending with configurable delays
- 🌐 Tamil & English language support
- 📝 Send text, links, images, and voice notes
- 🛑 STOP keyword auto-unsubscribe
- ⚠️ Auto-pause on disconnect or errors
- 📊 Message logging and status tracking

## Prerequisites

- Node.js 18+ 
- MongoDB (local or Docker)
- Chrome/Chromium browser (for WhatsApp Web)

## Quick Start

```bash
# 1. Navigate to service directory
cd whatsapp-service

# 2. Install dependencies
npm install

# 3. Copy environment file
cp .env.example .env

# 4. Start MongoDB (if using Docker)
docker-compose up -d mongodb

# 5. Start the service
npm start
```

## Configuration

Edit `.env` file:

```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/shekinahtv
MESSAGE_DELAY_MS=3000
BATCH_SIZE=10
BATCH_DELAY_MS=60000
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/qr` | Get QR code for login |
| GET | `/status` | WhatsApp connection status |
| POST | `/contacts` | Add/import contacts |
| POST | `/send` | Send single message |
| POST | `/broadcast` | Send batch messages |
| GET | `/logs` | View message logs |

## Project Structure

```
whatsapp-service/
├── src/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── contactController.js
│   │   ├── messageController.js
│   │   └── whatsappController.js
│   ├── models/
│   │   ├── Contact.js
│   │   ├── Message.js
│   │   └── MessageLog.js
│   ├── services/
│   │   ├── whatsappService.js
│   │   ├── messageQueue.js
│   │   └── unsubscribeHandler.js
│   ├── routes/
│   │   └── api.js
│   ├── utils/
│   │   ├── logger.js
│   │   └── validators.js
│   └── index.js
├── templates/
│   ├── en/
│   └── ta/
├── media/
├── .env.example
├── docker-compose.yml
└── package.json
```

## License

MIT - Free for ministry use
