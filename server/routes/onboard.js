const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

const Cadet = require('../models/Cadet');
const OnboardStaff = require('../models/OnboardStaff');
const SupportTicket = require('../models/SupportTicket');
const User = require('../models/User');
const { JWT_SECRET } = require('../middleware/auth');
const { protectCadet, protectStaff, requireStaffPermission } = require('../middleware/onboardAuth');

const signToken = (id, type) => {
  return jwt.sign({ id, type }, JWT_SECRET, { expiresIn: '7d' });
};

const sanitizeCadet = (cadetDoc) => {
  const obj = cadetDoc.toObject ? cadetDoc.toObject() : { ...cadetDoc };
  delete obj.password;
  return obj;
};

const sanitizeStaff = (staffDoc) => {
  const obj = staffDoc.toObject ? staffDoc.toObject() : { ...staffDoc };
  delete obj.password;
  return obj;
};

// ==========================================
// 1. CADET AUTHENTICATION
// ==========================================

// @route   POST /api/onboard/cadet/register
router.post('/cadet/register', async (req, res) => {
  try {
    const { fullName, email, password, stream, studentId, cdcNumber, batchNumber } = req.body;

    if (!fullName || !email || !password || !stream) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, password, and programme (NOC/EOC) are required.',
      });
    }

    if (!['Deck', 'Engine', 'NOC', 'EOC'].includes(stream)) {
      return res.status(400).json({ success: false, message: 'Programme must be NOC or EOC.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await Cadet.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A cadet account with this email already exists.' });
    }

    const cadet = await Cadet.create({
      fullName: fullName.trim().toUpperCase(),
      email: normalizedEmail,
      password,
      stream,
      studentId: studentId ? studentId.trim() : '',
      cdcNumber: cdcNumber ? cdcNumber.trim() : '',
      trainingDetails: {
        batchNumber: batchNumber ? String(batchNumber).trim() : '',
      },
    });

    const token = signToken(cadet._id, 'cadet');
    res.status(201).json({
      success: true,
      token,
      cadet: sanitizeCadet(cadet),
    });
  } catch (error) {
    console.error('Cadet register error:', error);
    res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
});

// @route   POST /api/onboard/cadet/login
router.post('/cadet/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const cadet = await Cadet.findOne({ email: email.toLowerCase().trim() });
    if (!cadet || !(await cadet.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken(cadet._id, 'cadet');
    res.json({
      success: true,
      token,
      cadet: sanitizeCadet(cadet),
    });
  } catch (error) {
    console.error('Cadet login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
});

// ==========================================
// 2. CADET PORTAL (SELF-SERVICE)
// ==========================================

// @route   GET /api/onboard/cadet/me
router.get('/cadet/me', protectCadet, async (req, res) => {
  res.json({ success: true, cadet: req.cadet });
});

// @route   PUT /api/onboard/cadet/profile
router.put('/cadet/profile', protectCadet, async (req, res) => {
  try {
    const { fullName, stream, studentId, cdcNumber, personalDetails, trainingDetails } = req.body;
    const cadet = await Cadet.findById(req.cadet._id);
    if (!cadet) {
      return res.status(404).json({ success: false, message: 'Cadet not found.' });
    }

    if (fullName) cadet.fullName = fullName.trim().toUpperCase();
    if (stream && ['Deck', 'Engine', 'NOC', 'EOC'].includes(stream)) cadet.stream = stream;
    if (studentId !== undefined) cadet.studentId = String(studentId).trim();
    if (cdcNumber !== undefined) cadet.cdcNumber = String(cdcNumber).trim();

    if (personalDetails && typeof personalDetails === 'object') {
      cadet.personalDetails = {
        ...cadet.personalDetails.toObject(),
        ...personalDetails,
      };
    }

    if (trainingDetails && typeof trainingDetails === 'object') {
      cadet.trainingDetails = {
        ...cadet.trainingDetails.toObject(),
        ...trainingDetails,
      };
    }

    await cadet.save();
    res.json({ success: true, message: 'Profile & training details saved.', cadet: sanitizeCadet(cadet) });
  } catch (error) {
    console.error('Cadet profile update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
});

// @route   PUT /api/onboard/cadet/placement1
router.put('/cadet/placement1', protectCadet, async (req, res) => {
  try {
    const cadet = await Cadet.findById(req.cadet._id);
    if (!cadet) {
      return res.status(404).json({ success: false, message: 'Cadet not found.' });
    }

    const {
      vesselName,
      imoNumber,
      vesselType,
      shippingCompany,
      manningAgent,
      rank,
      joiningPort,
      signOnDate,
      signOffDate,
      status,
      remarks,
    } = req.body;

    if (!vesselName || !shippingCompany || !signOnDate) {
      return res.status(400).json({
        success: false,
        message: 'Vessel name, shipping company, and sign-on date are required for Placement 1.',
      });
    }

    cadet.placement1 = {
      ...cadet.placement1.toObject(),
      isRecorded: true,
      isConfirmed: true,
      vesselName: vesselName.trim(),
      imoNumber: imoNumber ? imoNumber.trim() : '',
      vesselType: vesselType ? vesselType.trim() : '',
      shippingCompany: shippingCompany.trim(),
      manningAgent: manningAgent ? manningAgent.trim() : '',
      rank: rank ? rank.trim() : `${cadet.stream} Cadet`,
      joiningPort: joiningPort ? joiningPort.trim() : '',
      signOnDate,
      signOffDate: signOffDate || '',
      status: ['Not Started', 'Confirmed', 'Onboard', 'Completed'].includes(status) ? status : 'Onboard',
      remarks: remarks ? remarks.trim() : '',
      updatedAt: new Date(),
    };

    await cadet.save();
    res.json({ success: true, message: 'First onboard placement saved.', cadet: sanitizeCadet(cadet) });
  } catch (error) {
    console.error('Placement 1 update error:', error);
    res.status(500).json({ success: false, message: 'Failed to save first placement.' });
  }
});

// @route   PUT /api/onboard/cadet/placement2
router.put('/cadet/placement2', protectCadet, async (req, res) => {
  try {
    const cadet = await Cadet.findById(req.cadet._id);
    if (!cadet) {
      return res.status(404).json({ success: false, message: 'Cadet not found.' });
    }

    if (!cadet.placement1 || !cadet.placement1.isRecorded) {
      return res.status(400).json({
        success: false,
        message: 'Please record your First Onboard Placement before adding your Second Placement.',
      });
    }

    const {
      vesselName,
      imoNumber,
      vesselType,
      shippingCompany,
      manningAgent,
      rank,
      joiningPort,
      signOnDate,
      signOffDate,
      status,
      remarks,
    } = req.body;

    if (!vesselName || !shippingCompany || !signOnDate) {
      return res.status(400).json({
        success: false,
        message: 'Vessel name, shipping company, and sign-on/joining date are required for Placement 2.',
      });
    }

    cadet.placement2 = {
      ...cadet.placement2.toObject(),
      isRecorded: true,
      isConfirmed: true,
      vesselName: vesselName.trim(),
      imoNumber: imoNumber ? imoNumber.trim() : '',
      vesselType: vesselType ? vesselType.trim() : '',
      shippingCompany: shippingCompany.trim(),
      manningAgent: manningAgent ? manningAgent.trim() : '',
      rank: rank ? rank.trim() : `${cadet.stream} Cadet`,
      joiningPort: joiningPort ? joiningPort.trim() : '',
      signOnDate,
      signOffDate: signOffDate || '',
      status: ['Not Started', 'Confirmed', 'Onboard', 'Completed'].includes(status) ? status : 'Confirmed',
      remarks: remarks ? remarks.trim() : '',
      updatedAt: new Date(),
    };

    await cadet.save();
    res.json({ success: true, message: 'Second onboard placement saved.', cadet: sanitizeCadet(cadet) });
  } catch (error) {
    console.error('Placement 2 update error:', error);
    res.status(500).json({ success: false, message: 'Failed to save second placement.' });
  }
});

// @route   PUT /api/onboard/cadet/placement3
router.put('/cadet/placement3', protectCadet, async (req, res) => {
  try {
    const cadet = await Cadet.findById(req.cadet._id);
    if (!cadet) {
      return res.status(404).json({ success: false, message: 'Cadet not found.' });
    }

    if (!cadet.placement2 || !cadet.placement2.isRecorded) {
      return res.status(400).json({
        success: false,
        message: 'Please record your Second Onboard Placement before adding your Third Placement.',
      });
    }

    const {
      vesselName,
      imoNumber,
      vesselType,
      shippingCompany,
      manningAgent,
      rank,
      joiningPort,
      signOnDate,
      signOffDate,
      status,
      remarks,
    } = req.body;

    if (!vesselName || !shippingCompany || !signOnDate) {
      return res.status(400).json({
        success: false,
        message: 'Vessel name, shipping company, and sign-on/joining date are required for Placement 3.',
      });
    }

    cadet.placement3 = {
      ...cadet.placement3.toObject(),
      isRecorded: true,
      isConfirmed: true,
      vesselName: vesselName.trim(),
      imoNumber: imoNumber ? imoNumber.trim() : '',
      vesselType: vesselType ? vesselType.trim() : '',
      shippingCompany: shippingCompany.trim(),
      manningAgent: manningAgent ? manningAgent.trim() : '',
      rank: rank ? rank.trim() : `${cadet.stream} Cadet`,
      joiningPort: joiningPort ? joiningPort.trim() : '',
      signOnDate,
      signOffDate: signOffDate || '',
      status: ['Not Started', 'Confirmed', 'Onboard', 'Completed'].includes(status) ? status : 'Confirmed',
      remarks: remarks ? remarks.trim() : '',
      updatedAt: new Date(),
    };

    await cadet.save();
    res.json({ success: true, message: 'Third onboard placement saved.', cadet: sanitizeCadet(cadet) });
  } catch (error) {
    console.error('Placement 3 update error:', error);
    res.status(500).json({ success: false, message: 'Failed to save third placement.' });
  }
});

// ==========================================
// 2B. CADET SUPPORT TICKETS (ONBOARD LIVE TRACKING)
// ==========================================

// @route   GET /api/onboard/cadet/tickets
router.get('/cadet/tickets', protectCadet, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ cadet: req.cadet._id }).sort({ updatedAt: -1 });
    res.json({ success: true, tickets });
  } catch (error) {
    console.error('Fetch cadet tickets error:', error);
    res.status(500).json({ success: false, message: 'Failed to load support tickets.' });
  }
});

// @route   POST /api/onboard/cadet/tickets
router.post('/cadet/tickets', protectCadet, async (req, res) => {
  try {
    const { subject, category, vesselName, currentPortOrPosition, priority, message } = req.body;
    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Subject and message are required to raise a ticket.',
      });
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const ticketNumber = `MSTI-${new Date().getFullYear().toString().slice(-2)}${randomCode}`;

    const ticket = await SupportTicket.create({
      ticketNumber,
      cadet: req.cadet._id,
      subject: subject.trim(),
      category: ['Onboard Issue', 'Sea-Time / Placement', 'Documentation / CDC', 'Emergency', 'General'].includes(category)
        ? category
        : 'Onboard Issue',
      vesselName: vesselName ? vesselName.trim() : '',
      currentPortOrPosition: currentPortOrPosition ? currentPortOrPosition.trim() : '',
      priority: priority === 'Urgent' ? 'Urgent' : 'Normal',
      status: 'Open',
      messages: [
        {
          senderRole: 'cadet',
          senderName: req.cadet.fullName,
          text: message.trim(),
        },
      ],
    });

    res.status(201).json({ success: true, message: 'Support ticket created.', ticket });
  } catch (error) {
    console.error('Create cadet ticket error:', error);
    res.status(500).json({ success: false, message: 'Failed to create support ticket.' });
  }
});

// @route   POST /api/onboard/cadet/tickets/:id/reply
router.post('/cadet/tickets/:id/reply', protectCadet, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Reply message cannot be empty.' });
    }

    const ticket = await SupportTicket.findOne({ _id: req.params.id, cadet: req.cadet._id });
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    ticket.messages.push({
      senderRole: 'cadet',
      senderName: req.cadet.fullName,
      text: text.trim(),
    });
    if (ticket.status === 'Resolved') {
      ticket.status = 'Open';
    }
    await ticket.save();

    res.json({ success: true, ticket });
  } catch (error) {
    console.error('Cadet ticket reply error:', error);
    res.status(500).json({ success: false, message: 'Failed to send reply.' });
  }
});

// ==========================================
// 3. STAFF ADMIN AUTHENTICATION
// ==========================================

// @route   POST /api/onboard/staff/login
router.post('/staff/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let staff = await OnboardStaff.findOne({ email: normalizedEmail });

    // Bootstrap Super Admin if not yet created in OnboardStaff
    if (!staff) {
      const matchesDefaultAdmin =
        normalizedEmail === 'onboard.admin@msti.lk' && password === 'Msti@Onb0ard#2026!';
      if (matchesDefaultAdmin) {
        staff = await OnboardStaff.create({
          name: 'MSTI Super Admin',
          email: normalizedEmail,
          password,
          designation: 'Portal Administrator',
          isSuperAdmin: true,
          isActive: true,
          permissions: {
            viewRecords: true,
            editRecords: true,
            manageUsers: true,
          },
        });
      } else {
        const staffCount = await OnboardStaff.countDocuments();
        if (staffCount === 0) {
          const mainAdmin = await User.findOne({ email: normalizedEmail });
          if (mainAdmin && (await mainAdmin.matchPassword(password))) {
            staff = await OnboardStaff.create({
              name: mainAdmin.name || 'MSTI Super Admin',
              email: normalizedEmail,
              password,
              designation: 'Portal Administrator',
              isSuperAdmin: true,
              isActive: true,
              permissions: {
                viewRecords: true,
                editRecords: true,
                manageUsers: true,
              },
            });
          }
        }
      }
    }

    if (!staff) {
      return res.status(401).json({ success: false, message: 'Invalid staff credentials.' });
    }

    if (!staff.isActive) {
      return res.status(403).json({ success: false, message: 'Your staff account has been deactivated.' });
    }

    const isMatch = await staff.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid staff credentials.' });
    }

    const token = signToken(staff._id, 'staff');
    res.json({
      success: true,
      token,
      staff: sanitizeStaff(staff),
    });
  } catch (error) {
    console.error('Staff login error:', error);
    res.status(500).json({ success: false, message: 'Server error during staff login.' });
  }
});

// @route   GET /api/onboard/staff/me
router.get('/staff/me', protectStaff, async (req, res) => {
  res.json({ success: true, staff: req.staff });
});

// ==========================================
// 4. ADMIN — CADET RECORDS (viewRecords / editRecords)
// ==========================================

// @route   GET /api/onboard/admin/cadets
router.get('/admin/cadets', protectStaff, requireStaffPermission('viewRecords'), async (req, res) => {
  try {
    const { stream, batchNumber, search, placementStatus } = req.query;
    const query = {};

    if (stream === 'NOC' || stream === 'Deck') {
      query.stream = { $in: ['NOC', 'Deck'] };
    } else if (stream === 'EOC' || stream === 'Engine') {
      query.stream = { $in: ['EOC', 'Engine'] };
    }

    if (batchNumber && batchNumber.trim()) {
      query['trainingDetails.batchNumber'] = batchNumber.trim();
    }

    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      query.$or = [
        { fullName: rx },
        { email: rx },
        { studentId: rx },
        { cdcNumber: rx },
        { 'personalDetails.nicNumber': rx },
        { 'personalDetails.passportNumber': rx },
        { 'personalDetails.nicOrPassport': rx },
        { 'trainingDetails.batchNumber': rx },
        { 'placement1.vesselName': rx },
        { 'placement1.shippingCompany': rx },
        { 'placement2.vesselName': rx },
        { 'placement2.shippingCompany': rx },
        { 'placement3.vesselName': rx },
        { 'placement3.shippingCompany': rx },
      ];
    }

    if (placementStatus === 'p1_recorded') {
      query['placement1.isRecorded'] = true;
    } else if (placementStatus === 'p2_recorded') {
      query['placement2.isRecorded'] = true;
    } else if (placementStatus === 'p3_recorded') {
      query['placement3.isRecorded'] = true;
    } else if (placementStatus === 'unplaced') {
      query['placement1.isRecorded'] = { $ne: true };
    }

    const cadets = await Cadet.find(query).select('-password').sort({ updatedAt: -1 });

    // Overall stats across all cadets
    const allCadets = await Cadet.find({}).select('stream placement1.isRecorded placement2.isRecorded placement3.isRecorded');
    const stats = {
      total: allCadets.length,
      deck: allCadets.filter((c) => c.stream === 'Deck' || c.stream === 'NOC').length,
      engine: allCadets.filter((c) => c.stream === 'Engine' || c.stream === 'EOC').length,
      placement1Count: allCadets.filter((c) => c.placement1?.isRecorded).length,
      placement2Count: allCadets.filter((c) => c.placement2?.isRecorded).length,
      placement3Count: allCadets.filter((c) => c.placement3?.isRecorded).length,
    };

    res.json({ success: true, cadets, stats });
  } catch (error) {
    console.error('Admin fetch cadets error:', error);
    res.status(500).json({ success: false, message: 'Failed to load cadet records.' });
  }
});

// @route   GET /api/onboard/admin/cadets/:id
router.get('/admin/cadets/:id', protectStaff, requireStaffPermission('viewRecords'), async (req, res) => {
  try {
    const cadet = await Cadet.findById(req.params.id).select('-password');
    if (!cadet) {
      return res.status(404).json({ success: false, message: 'Cadet record not found.' });
    }
    res.json({ success: true, cadet });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load cadet record.' });
  }
});

// @route   PUT /api/onboard/admin/cadets/:id
router.put('/admin/cadets/:id', protectStaff, requireStaffPermission('editRecords'), async (req, res) => {
  try {
    const cadet = await Cadet.findById(req.params.id);
    if (!cadet) {
      return res.status(404).json({ success: false, message: 'Cadet record not found.' });
    }

    const {
      fullName,
      stream,
      studentId,
      cdcNumber,
      personalDetails,
      trainingDetails,
      placement1,
      placement2,
      placement3,
      adminNotes,
    } = req.body;

    if (fullName) cadet.fullName = fullName.trim().toUpperCase();
    if (stream && ['Deck', 'Engine', 'NOC', 'EOC'].includes(stream)) cadet.stream = stream;
    if (studentId !== undefined) cadet.studentId = String(studentId).trim();
    if (cdcNumber !== undefined) cadet.cdcNumber = String(cdcNumber).trim();
    if (adminNotes !== undefined) cadet.adminNotes = String(adminNotes).trim();

    if (personalDetails && typeof personalDetails === 'object') {
      cadet.personalDetails = { ...cadet.personalDetails.toObject(), ...personalDetails };
    }
    if (trainingDetails && typeof trainingDetails === 'object') {
      cadet.trainingDetails = { ...cadet.trainingDetails.toObject(), ...trainingDetails };
    }
    if (placement1 && typeof placement1 === 'object') {
      cadet.placement1 = { ...cadet.placement1.toObject(), ...placement1, updatedAt: new Date() };
    }
    if (placement2 && typeof placement2 === 'object') {
      cadet.placement2 = { ...cadet.placement2.toObject(), ...placement2, updatedAt: new Date() };
    }
    if (placement3 && typeof placement3 === 'object') {
      cadet.placement3 = { ...cadet.placement3.toObject(), ...placement3, updatedAt: new Date() };
    }

    await cadet.save();
    res.json({ success: true, message: 'Cadet record updated.', cadet: sanitizeCadet(cadet) });
  } catch (error) {
    console.error('Admin update cadet error:', error);
    res.status(500).json({ success: false, message: 'Failed to update cadet record.' });
  }
});

// @route   DELETE /api/onboard/admin/cadets/:id
router.delete('/admin/cadets/:id', protectStaff, requireStaffPermission('editRecords'), async (req, res) => {
  try {
    const cadet = await Cadet.findByIdAndDelete(req.params.id);
    if (!cadet) {
      return res.status(404).json({ success: false, message: 'Cadet record not found.' });
    }
    res.json({ success: true, message: 'Cadet record deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete cadet record.' });
  }
});

// ==========================================
// 4B. ADMIN — SUPPORT TICKETS
// ==========================================

// @route   GET /api/onboard/admin/tickets
router.get('/admin/tickets', protectStaff, requireStaffPermission('viewRecords'), async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && ['Open', 'In Progress', 'Resolved'].includes(status)) {
      query.status = status;
    }
    const tickets = await SupportTicket.find(query)
      .populate('cadet', 'fullName email stream studentId cdcNumber personalDetails.phone personalDetails.whatsapp trainingDetails.batchNumber')
      .sort({ updatedAt: -1 });
    res.json({ success: true, tickets });
  } catch (error) {
    console.error('Admin fetch tickets error:', error);
    res.status(500).json({ success: false, message: 'Failed to load support tickets.' });
  }
});

// @route   PUT /api/onboard/admin/tickets/:id
router.put('/admin/tickets/:id', protectStaff, requireStaffPermission('editRecords'), async (req, res) => {
  try {
    const { status, replyText } = req.body;
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    if (status && ['Open', 'In Progress', 'Resolved'].includes(status)) {
      ticket.status = status;
    }

    if (replyText && replyText.trim()) {
      ticket.messages.push({
        senderRole: 'staff',
        senderName: req.staff.name || 'MSTI Staff',
        text: replyText.trim(),
      });
      if (!status && ticket.status === 'Open') {
        ticket.status = 'In Progress';
      }
    }

    await ticket.save();
    const populated = await SupportTicket.findById(ticket._id).populate(
      'cadet',
      'fullName email stream studentId cdcNumber personalDetails.phone personalDetails.whatsapp trainingDetails.batchNumber'
    );
    res.json({ success: true, message: 'Ticket updated.', ticket: populated });
  } catch (error) {
    console.error('Admin update ticket error:', error);
    res.status(500).json({ success: false, message: 'Failed to update ticket.' });
  }
});

// ==========================================
// 5. ADMIN — STAFF USER & PERMISSION MANAGEMENT (manageUsers)
// ==========================================

// @route   GET /api/onboard/admin/staff
router.get('/admin/staff', protectStaff, requireStaffPermission('manageUsers'), async (req, res) => {
  try {
    const staffList = await OnboardStaff.find({}).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, staff: staffList });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load staff users.' });
  }
});

// @route   POST /api/onboard/admin/staff
router.post('/admin/staff', protectStaff, requireStaffPermission('manageUsers'), async (req, res) => {
  try {
    const { name, email, password, designation, permissions } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await OnboardStaff.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A staff account with this email already exists.' });
    }

    const staff = await OnboardStaff.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      designation: designation ? designation.trim() : 'Placement Officer',
      isSuperAdmin: false,
      isActive: true,
      permissions: {
        viewRecords: permissions?.viewRecords !== undefined ? !!permissions.viewRecords : true,
        editRecords: !!permissions?.editRecords,
        manageUsers: !!permissions?.manageUsers,
      },
    });

    res.status(201).json({ success: true, message: 'Staff account created.', staff: sanitizeStaff(staff) });
  } catch (error) {
    console.error('Create staff error:', error);
    res.status(500).json({ success: false, message: 'Failed to create staff account.' });
  }
});

// @route   PUT /api/onboard/admin/staff/:id
router.put('/admin/staff/:id', protectStaff, requireStaffPermission('manageUsers'), async (req, res) => {
  try {
    const staff = await OnboardStaff.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff account not found.' });
    }

    const { name, designation, isActive, permissions, password } = req.body;
    if (name) staff.name = name.trim();
    if (designation !== undefined) staff.designation = designation.trim();
    if (isActive !== undefined && String(staff._id) !== String(req.staff._id)) {
      staff.isActive = !!isActive;
    }
    if (permissions && typeof permissions === 'object') {
      staff.permissions = {
        viewRecords: !!permissions.viewRecords,
        editRecords: !!permissions.editRecords,
        manageUsers: !!permissions.manageUsers,
      };
    }
    if (password && password.length >= 6) {
      staff.password = password;
    }

    await staff.save();
    res.json({ success: true, message: 'Staff account updated.', staff: sanitizeStaff(staff) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update staff account.' });
  }
});

// @route   DELETE /api/onboard/admin/staff/:id
router.delete('/admin/staff/:id', protectStaff, requireStaffPermission('manageUsers'), async (req, res) => {
  try {
    if (String(req.params.id) === String(req.staff._id)) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
    }
    const staff = await OnboardStaff.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff account not found.' });
    }
    if (staff.isSuperAdmin) {
      return res.status(400).json({ success: false, message: 'Super Admin account cannot be deleted.' });
    }
    await staff.deleteOne();
    res.json({ success: true, message: 'Staff account deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete staff account.' });
  }
});

module.exports = router;
