# Dellivery NDR Rescue – Architecture

## 1. System Overview

Dellivery NDR Rescue helps D2C brands recover failed deliveries by engaging customers through a multilingual chat interface.

### Architecture Diagram

```mermaid
flowchart TD
    A[Mock TMS API] --> B[Express Backend]
    B --> C[MongoDB Database]
    B --> D[Multilingual Chat Agent]
    E[React Frontend] --> B
    D --> B
    B --> F[Delivery Status Update]
    F --> A
    E --> G[NDR Operations Dashboard]
```

## 2. Technology Stack

- Frontend: React and Vite
- Backend: Node.js and Express
- Database: MongoDB Atlas
- Database ODM: Mongoose
- API integration: Axios / Fetch
- Hosting: Vercel (frontend) and Render (backend)

## 3. Data Model

### NDR Shipment
- AWB: Unique shipment tracking number
- Customer details: Name and contact information
- Address: Delivery address, city and pincode
- Status: Current delivery status
- Failure reason: Reason for unsuccessful delivery
- Payment mode: COD or prepaid
- COD amount: Amount to collect, where applicable
- Next attempt: Scheduled delivery date and time slot

### Chat Session
- Customer identifier
- Selected AWB
- Preferred language
- Previous conversation intent
- Delivery date and slot
- Conversation state

## 4. Recovery Workflow

1. Failed delivery information is retrieved from the TMS.
2. The operations dashboard displays NDR shipments.
3. An operator selects a shipment and starts the customer chat.
4. The agent communicates in the customer's language.
5. It identifies the failure reason and confirms customer intent.
6. It collects corrected delivery information or a preferred delivery slot.
7. The backend updates the shipment recovery status through the TMS integration.
8. The dashboard displays the latest available outcome.

## 5. Technical Trade-offs

- A web-based chat prototype was used instead of a live WhatsApp Business integration to simplify the pilot.
- A rule-based conversational flow provides predictable recovery steps without depending on an external LLM API.
- MongoDB stores shipment and conversation session information.
- Render Free hosting reduces deployment cost but may introduce cold-start delays.
- The frontend and backend are deployed separately to simplify development and scaling.

## 6. Limitations and Future Improvements

- Integrate the official WhatsApp Business API.
- Add production-grade LLM-based multilingual intent detection.
- Add automated webhook processing for incoming NDR events.
- Implement authentication and role-based access for operations users.
- Add recovery-rate analytics and monitoring.