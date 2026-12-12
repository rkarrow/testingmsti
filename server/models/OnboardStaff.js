const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const onboardStaffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    designation: { type: String, trim: true, default: 'Placement Officer' },
    isSuperAdmin: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    permissions: {
      viewRecords: { type: Boolean, default: true },
      editRecords: { type: Boolean, default: false },
      manageUsers: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

onboardStaffSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

onboardStaffSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('OnboardStaff', onboardStaffSchema);
