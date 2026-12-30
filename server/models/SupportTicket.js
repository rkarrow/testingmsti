const mongoose = require('mongoose');

const ticketMessageSchema = new mongoose.Schema(
  {
    senderRole: { type: String, enum: ['cadet', 'staff'], required: true },
    senderName: { type: String, trim: true, required: true },
    text: { type: String, trim: true, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true, trim: true },
    cadet: { type: mongoose.Schema.Types.ObjectId, ref: 'Cadet', required: true },
    subject: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Onboard Issue', 'Sea-Time / Placement', 'Documentation / CDC', 'Emergency', 'General'],
      default: 'Onboard Issue',
    },
    vesselName: { type: String, trim: true, default: '' },
    currentPortOrPosition: { type: String, trim: true, default: '' },
    priority: {
      type: String,
      enum: ['Normal', 'Urgent'],
      default: 'Normal',
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Resolved'],
      default: 'Open',
    },
    messages: { type: [ticketMessageSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
