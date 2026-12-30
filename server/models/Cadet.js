const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const placementSchema = new mongoose.Schema(
  {
    isRecorded: { type: Boolean, default: false },
    isConfirmed: { type: Boolean, default: false },
    vesselName: { type: String, trim: true, default: '' },
    imoNumber: { type: String, trim: true, default: '' },
    vesselType: { type: String, trim: true, default: '' },
    shippingCompany: { type: String, trim: true, default: '' },
    manningAgent: { type: String, trim: true, default: '' },
    rank: { type: String, trim: true, default: '' },
    joiningPort: { type: String, trim: true, default: '' },
    signOnDate: { type: String, trim: true, default: '' },
    signOffDate: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Not Started', 'Confirmed', 'Onboard', 'Completed'],
      default: 'Not Started',
    },
    remarks: { type: String, trim: true, default: '' },
    verifiedByStaff: { type: Boolean, default: false },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const periodSchema = new mongoose.Schema(
  {
    commencedDate: { type: String, trim: true, default: '' },
    completionDate: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const cadetSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, uppercase: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    stream: {
      type: String,
      enum: ['Deck', 'Engine', 'NOC', 'EOC'],
      required: true,
    },
    studentId: { type: String, trim: true, default: '' },
    cdcNumber: { type: String, trim: true, default: '' },

    // Personal Details
    personalDetails: {
      nicNumber: { type: String, trim: true, default: '' },
      passportNumber: { type: String, trim: true, default: '' },
      nicOrPassport: { type: String, trim: true, default: '' },
      dateOfBirth: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      whatsapp: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: '' },
      emergencyContactName: { type: String, trim: true, default: '' },
      emergencyContactPhone: { type: String, trim: true, default: '' },
    },

    // Training Details
    trainingDetails: {
      batchNumber: { type: String, trim: true, default: '' },
      intakeYear: { type: String, trim: true, default: '' },
      preSeaCompletionDate: { type: String, trim: true, default: '' },
      stcwCompleted: { type: Boolean, default: false },
      medicalFitnessValidUntil: { type: String, trim: true, default: '' },
      passportExpiry: { type: String, trim: true, default: '' },
      cdcExpiry: { type: String, trim: true, default: '' },
      trainingNotes: { type: String, trim: true, default: '' },
      phase1: { type: periodSchema, default: () => ({}) },
      phase3: { type: periodSchema, default: () => ({}) },
      phase4: { type: periodSchema, default: () => ({}) },
      cdlTraining: { type: periodSchema, default: () => ({}) },
      cgrTraining: { type: periodSchema, default: () => ({}) },
      portAuthorityTraining: { type: periodSchema, default: () => ({}) },
      cocAcquiredDate: { type: String, trim: true, default: '' },
    },

    // Onboard Placements
    placement1: { type: placementSchema, default: () => ({}) },
    placement2: { type: placementSchema, default: () => ({}) },
    placement3: { type: placementSchema, default: () => ({}) },

    adminNotes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

cadetSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

cadetSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('Cadet', cadetSchema);
