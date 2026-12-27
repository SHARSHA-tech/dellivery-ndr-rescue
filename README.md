# Dellivery NDR Rescue
### AI-powered delivery failure recovery through conversational automation

## Project Overview

Dellivery NDR Rescue is a conversational delivery recovery system designed to reduce Return to Origin (RTO) losses by helping customers resolve Non-Delivery Report (NDR) issues.

Customers can interact with the agent in English, Hindi, Hinglish, and Tamil. The system supports delivery rescheduling, address correction, payment assistance, RTO confirmation, customer opt-out, and human-agent escalation.

## Key Features

- NDR dashboard with shipment records.
- Search, filtering, and pagination.
- Customer chat interface.
- Multilingual intent detection and responses.
- Delivery reattempt scheduling.
- Duplicate reattempt prevention.
- Address correction.
- COD-to-prepaid payment link generation.
- RTO confirmation.
- STOP keyword handling and customer opt-out.
- Human-agent handoff.
- Operations dashboard to view and resolve handoffs.
- Mock TMS integration for shipment updates.

## Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Node.js
- Express.js
- Axios

**Database**
- MongoDB
- Mongoose

**Integration**
- Dellivery mock TMS API
- REST APIs

## Architecture

1. TMS provides NDR shipment information.
2. Backend retrieves and processes shipment records.
3. Customers interact with the conversational agent through the web chat.
4. The agent detects customer intent and guides customers through the resolution flow.
5. Backend validates requests and updates the TMS.
6. Operations dashboard displays conversations requiring human assistance.

## Project Structure

```text
dellivery-ndr-rescue/
|-- client/
|   |-- src/
|       |-- App.jsx
|       |-- ...
|-- server/
|   |-- server.js
|   |-- agentEngine.js
|   |-- shipmentRoutes.js
|   |-- package.json
|   |-- ...
|-- client_brief.md
|-- kickoff_transcript.md
|-- ndr_events.jsonl
|-- sample_conversations.jsonl
|-- README.md
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB
- TMS sandbox API credentials

### 1. Open the project

Open the `dellivery-ndr-rescue` project folder in VS Code.

### 2. Start the backend

Open a terminal in the project folder:

```bash
cd server
npm install
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 3. Start the frontend

Open a second terminal in the project folder:

```bash
cd client
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

### 4. Environment Configuration

The backend requires environment variables for MongoDB and the Dellivery mock TMS API.

1. Open the server folder.
2. Copy `.env.example` and rename the copy to `.env`.
3. Open `.env` and enter your own credentials.

Required variables:
- PORT
- MONGODB_URI
- TMS_BASE_URL
- TMS_API_KEY

Never upload your actual `.env` file or share your credentials publicly.

## Main API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/ndr` | Retrieve NDR records |
| GET | `/api/shipments/:awb` | Retrieve shipment details |
| POST | `/api/agent/message` | Process customer messages |
| GET | `/api/agent/session/:sessionId` | Retrieve agent session |
| GET | `/api/operations/handoffs` | Retrieve human handoffs |
| PATCH | `/api/operations/handoffs/:sessionId/resolve` | Resolve a handoff |

Additional shipment endpoints support reattempt scheduling, address updates, payment assistance, RTO confirmation, and opt-out handling.

## Testing and Validation

The following workflows have been tested:

- English, Hindi, Tamil, and Hinglish conversations.
- Delivery reattempt scheduling and TMS write-back.
- Duplicate reattempt prevention.
- Address correction.
- COD-to-prepaid payment assistance.
- RTO confirmation.
- Customer STOP and opt-out handling.
- Human-agent escalation.
- Operations handoff resolution.

### Verified Reattempt Example

Shipment: `DLVF98D100012`

- Brand: Wakefit
- Status: `REATTEMPT_SCHEDULED`
- Delivery date: 28 December 2026
- Time slot: Evening
- Duplicate reattempt prevention verified.

## Important Note

This project implements a WhatsApp-style web chat prototype. It is not a live WhatsApp Business API integration.

## Login and Test Access

Authentication and user login are not implemented in this prototype.

No username or password is required. Open the application to access the NDR dashboard and customer chat.

## Feature Status

### Implemented
- NDR shipment dashboard, search, filtering, and pagination.
- Customer chat in English, Hindi, Hinglish, and Tamil.
- Delivery reattempt scheduling.
- Address correction.
- COD-to-prepaid payment assistance.
- RTO confirmation and customer opt-out.
- Human-agent handoff and operations resolution.
- Mock TMS shipment updates.

### Prototype Limitations
- Uses a WhatsApp-style web chat, not live WhatsApp.
- Conversational logic uses predefined rules and response flows, not a production AI language model.
- Production NDR webhook automation is not implemented.

## AI Usage Log

AI assistance was used during development for:
- Understanding project requirements and planning the architecture.
- Assistance with React, Node.js, Express, and MongoDB implementation.
- Debugging application and deployment issues.
- Reviewing and improving project documentation.

The deployed conversational workflow uses application-defined intent detection and response logic. It does not currently call an external generative AI model at runtime.

## Future Improvements

- Live WhatsApp Business API integration.
- Production-grade AI language model integration.
- Automated NDR event processing through webhooks.
- Advanced analytics and operational reporting.
- Expanded automated evaluation against the sample conversation dataset.

---

**Project:** Dellivery NDR Rescue  
**Purpose:** Reduce failed deliveries and RTO losses through conversational automation.