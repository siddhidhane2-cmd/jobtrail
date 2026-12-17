const mongoose = require('mongoose');

const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

const applicationSchema = new mongoose.Schema(
  {
    company: { type: String, required: [true, 'Company is required'], trim: true, maxlength: 100 },
    role: { type: String, required: [true, 'Role is required'], trim: true, maxlength: 100 },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    status: { type: String, enum: STATUSES, default: 'applied', index: true },
    appliedDate: { type: Date, default: Date.now },
    salary: { type: Number, min: 0, default: null },
    jobUrl: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

applicationSchema.index({ company: 'text', role: 'text' });

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUSES = STATUSES;
