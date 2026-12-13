const db = require('../models');
const { Op } = require('sequelize');
const { hashPassword } = require('../utils/password');
const crypto = require('crypto');
const { sendEmail, isConfigured } = require('../utils/email');
const { temporaryCredentialsEmail, verificationEmail } = require('../services/emailTemplates');

const BRANCHES = ['Main Tagum', 'Panabo', 'Sto. Tomas', 'Davao City', 'Mati City', 'Digos City'];

const generateTemporaryPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%*-_';
  const all = upper + lower + digits + symbols;
  const chars = [upper, lower, digits, symbols].map((set) => set[crypto.randomInt(set.length)]);
  while (chars.length < 24) chars.push(all[crypto.randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
};

const validatePassword = (password) => {
  if (!password || password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
  if (!/[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) return 'Password must contain at least one number or special character';
  return '';
};

exports.getActivityLogs = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const where = {};
    if (req.query.module) where.module = String(req.query.module).slice(0, 80);
    if (req.query.role) where.user_role = String(req.query.role).slice(0, 40);
    if (req.query.status) where.status = String(req.query.status).slice(0, 40);
    if (req.query.from || req.query.to) {
      where.created_at = {};
      if (req.query.from) {
        const start = new Date(`${req.query.from}T00:00:00+08:00`);
        if (Number.isNaN(start.getTime())) return res.status(400).json({ error: 'Invalid start date.' });
        where.created_at[Op.gte] = start;
      }
      if (req.query.to) {
        const end = new Date(`${req.query.to}T23:59:59.999+08:00`);
        if (Number.isNaN(end.getTime())) return res.status(400).json({ error: 'Invalid end date.' });
        where.created_at[Op.lte] = end;
      }
      if (where.created_at[Op.gte] && where.created_at[Op.lte] && where.created_at[Op.gte] > where.created_at[Op.lte]) {
        return res.status(400).json({ error: 'Start date must be on or before end date.' });
      }
    }
    const search = String(req.query.q || '').trim().slice(0, 100);
    if (search) {
      where[Op.or] = [
        { user_name: { [Op.iLike]: `%${search}%` } },
        { user_role: { [Op.iLike]: `%${search}%` } },
        { action: { [Op.iLike]: `%${search}%` } },
        { module: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } }
      ];
      if (/^\d+$/.test(search)) where[Op.or].push({ user_id: Number(search) });
    }
    const result = await db.AuditLog.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset: (page - 1) * limit
    });
    res.json({ logs: result.rows, total: result.count, page, limit, pages: Math.ceil(result.count / limit) });
  } catch (error) {
    console.error('Unable to load audit logs:', error.message);
    res.status(500).json({ error: 'Unable to load audit logs.' });
  }
};

const computeAge = (birthdate) => {
  if (!birthdate) return null;
  const today = new Date();
  const dob = new Date(birthdate);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
};

const formatUser = (user) => ({
  id: user.id,
  email: user.email,
  full_name: user.full_name,
  first_name: user.first_name,
  middle_name: user.middle_name,
  last_name: user.last_name,
  extension_name: user.extension_name,
  role: user.role,
  phone: user.phone,
  phone2: user.phone2,
  birthdate: user.birthdate,
  age: computeAge(user.birthdate),
  address: user.address,
  branch: user.branch,
  occupation: user.occupation,
  spouse_first_name: user.spouse_first_name,
  spouse_middle_name: user.spouse_middle_name,
  spouse_last_name: user.spouse_last_name,
  spouse_extension_name: user.spouse_extension_name,
  spouse_email: user.spouse_email,
  spouse_phone: user.spouse_phone,
  spouse_occupation: user.spouse_occupation,
  photo_url: user.photo_url,
  email_verified: user.email_verified,
  must_change_password: user.must_change_password,
  archived: user.archived,
  created_at: user.created_at,
  updated_at: user.updated_at
});

exports.createSeller = async (req, res) => {
  try {
    const {
      email, first_name, middle_name, last_name, extension_name,
      phone, phone2, birthdate, address, occupation, branch,
      spouse_first_name, spouse_middle_name, spouse_last_name, spouse_extension_name,
      spouse_email, spouse_phone, spouse_occupation
    } = req.body;

    if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !phone?.trim() || !birthdate || !address?.trim() || !occupation?.trim()) {
      return res.status(400).json({ error: 'Complete the required seller profile fields.' });
    }
    if (!BRANCHES.includes(branch)) return res.status(400).json({ error: 'Select a valid branch assignment.' });

    if (!isConfigured()) return res.status(503).json({ error: 'Seller invitation email is not configured. No account was created.' });

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.User.findOne({ where: { email: normalizedEmail } });
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    const pendingVerification = await db.OtpVerification.findOne({ where: { email: normalizedEmail } });
    if (pendingVerification && new Date(pendingVerification.expires_at) > new Date()) {
      return res.status(409).json({ error: 'An email verification is already pending for this address. Wait for it to expire or finish verification first.' });
    }
    if (pendingVerification) await pendingVerification.destroy();

    const full_name = [first_name, middle_name, last_name, extension_name].filter(Boolean).join(' ');
    const temporaryPassword = generateTemporaryPassword();
    const verificationCode = String(crypto.randomInt(100000, 1000000));
    const frontendUrl = String(process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
    const seller = await db.User.create({
      email: normalizedEmail,
      password_hash: await hashPassword(temporaryPassword),
      full_name,
      first_name: first_name.trim(),
      middle_name: middle_name?.trim() || null,
      last_name: last_name.trim(),
      extension_name: extension_name?.trim() || null,
      role: 'seller',
      email_verified: false,
      must_change_password: true,
      branch,
      phone: phone.trim(),
      phone2: phone2?.trim() || null,
      birthdate,
      address: address.trim(),
      occupation: occupation.trim(),
      spouse_first_name: spouse_first_name?.trim() || null,
      spouse_middle_name: spouse_middle_name?.trim() || null,
      spouse_last_name: spouse_last_name?.trim() || null,
      spouse_extension_name: spouse_extension_name?.trim() || null,
      spouse_email: spouse_email?.trim().toLowerCase() || null,
      spouse_phone: spouse_phone?.trim() || null,
      spouse_occupation: spouse_occupation?.trim() || null
    });

    let pending;
    const expiresAt = new Date(Date.now() + 3 * 60 * 1000);
    try {
      pending = await db.OtpVerification.create({
        email: normalizedEmail,
        phone: phone.trim(),
        code_hash: crypto.createHash('sha256').update(`${verificationCode}:${process.env.JWT_SECRET}`).digest('hex'),
        payload: { flow: 'admin_seller', user_id: seller.id, full_name: seller.full_name },
        expires_at: expiresAt,
        attempts: 0,
        last_sent_at: new Date()
      });
    } catch (error) {
      await seller.destroy();
      throw error;
    }

    const delivery = await sendEmail({
      to: seller.email,
      subject: 'Verify and activate your Terrava seller account',
      ...temporaryCredentialsEmail({
        name: seller.full_name,
        email: seller.email,
        password: temporaryPassword,
        verificationCode,
        verificationUrl: `${frontendUrl}/verify-email?email=${encodeURIComponent(seller.email)}&expiresAt=${encodeURIComponent(expiresAt.toISOString())}`
      })
    });
    if (!delivery.success) {
      await pending.destroy();
      await seller.destroy();
      return res.status(503).json({ error: 'Could not send the seller credentials. The account was not kept; please retry.' });
    }

    res.status(201).json({ user: formatUser(seller), message: 'Seller invitation sent. Email verification and temporary sign-in instructions were emailed.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateUserProfile = async (req, res) => {
  let pendingEmailChange = null;
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role === 'buyer') {
      return res.status(403).json({ error: 'Buyer profiles cannot be edited by an administrator.' });
    }
    if (user.role === 'admin' && req.user.id !== user.id) {
      return res.status(403).json({ error: 'Only the admin can update their own profile.' });
    }

    const requestedEmail = String(req.body.email || '').trim().toLowerCase();
    const emailChanged = requestedEmail && requestedEmail !== user.email.toLowerCase();
    if (emailChanged && user.role !== 'seller') {
      return res.status(403).json({ error: 'An administrator can only change a seller email address.' });
    }

    if (emailChanged) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestedEmail)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
      }
      if (!isConfigured()) {
        return res.status(503).json({ error: 'Email verification is not configured. The email address was not changed.' });
      }

      const duplicate = await db.User.findOne({
        where: { email: requestedEmail, id: { [Op.ne]: user.id } }
      });
      if (duplicate) return res.status(409).json({ error: 'That email address is already in use.' });

      const existingPending = await db.OtpVerification.findOne({ where: { email: requestedEmail } });
      if (existingPending && new Date(existingPending.expires_at) > new Date()) {
        return res.status(409).json({ error: 'An email verification is already pending for that address. Please try again after it expires.' });
      }
      if (existingPending) await existingPending.destroy();

      const code = String(crypto.randomInt(100000, 1000000));
      pendingEmailChange = await db.OtpVerification.create({
        email: requestedEmail,
        phone: user.phone || 'email-change',
        code_hash: crypto.createHash('sha256').update(`${code}:${process.env.JWT_SECRET}`).digest('hex'),
        payload: { flow: 'admin_email_change', user_id: user.id, full_name: user.full_name },
        expires_at: new Date(Date.now() + 3 * 60 * 1000),
        attempts: 0,
        last_sent_at: new Date()
      });

      const delivery = await sendEmail({
        to: requestedEmail,
        subject: 'Verify your updated Terrava email address',
        ...verificationEmail({ name: user.full_name, code })
      });
      if (!delivery.success) {
        await pendingEmailChange.destroy();
        return res.status(503).json({ error: 'Could not send a verification code. The email address was not changed.' });
      }
    }

    const {
      first_name, middle_name, last_name, extension_name,
      phone, phone2, birthdate, address, occupation, branch,
      spouse_first_name, spouse_middle_name, spouse_last_name, spouse_extension_name,
      spouse_email, spouse_phone, spouse_occupation
    } = req.body;

    const full_name = [first_name, middle_name, last_name, extension_name].filter(Boolean).join(' ') || user.full_name;

    await user.update({
      ...(emailChanged ? { email: requestedEmail, email_verified: false } : {}),
      full_name,
      first_name: first_name?.trim() || user.first_name,
      middle_name: middle_name?.trim() || null,
      last_name: last_name?.trim() || user.last_name,
      extension_name: extension_name?.trim() || null,
      phone: phone?.trim() || user.phone,
      phone2: phone2?.trim() || null,
      birthdate: birthdate || user.birthdate,
      address: address?.trim() || user.address,
      occupation: occupation?.trim() || user.occupation,
      branch: branch || user.branch,
      spouse_first_name: spouse_first_name?.trim() || null,
      spouse_middle_name: spouse_middle_name?.trim() || null,
      spouse_last_name: spouse_last_name?.trim() || null,
      spouse_extension_name: spouse_extension_name?.trim() || null,
      spouse_email: spouse_email?.trim().toLowerCase() || null,
      spouse_phone: spouse_phone?.trim() || null,
      spouse_occupation: spouse_occupation?.trim() || null
    });

    res.json({
      user: formatUser(user),
      ...(emailChanged ? { message: 'Seller email updated. A verification code was sent to the new address.' } : {})
    });
  } catch (error) {
    if (pendingEmailChange) await pendingEmailChange.destroy().catch(() => {});
    res.status(500).json({ error: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const where = req.query.role ? { role: req.query.role } : {};
    if (req.query.archived === 'true') {
      where.archived = true;
    } else if (req.query.archived === 'false' || !('archived' in req.query)) {
      where.archived = false;
    }
    const users = await db.User.findAll({
      where,
      attributes: [
        'id', 'email', 'full_name', 'role', 'phone', 'phone2', 'birthdate', 'address', 'branch', 'occupation',
        'first_name', 'middle_name', 'last_name', 'extension_name',
        'spouse_first_name', 'spouse_middle_name', 'spouse_last_name', 'spouse_extension_name',
        'spouse_email', 'spouse_phone', 'spouse_occupation', 'photo_url', 'archived', 'created_at'
      ],
      order: [['created_at', 'DESC']]
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getBuyers = async (req, res) => {
  try {
    const { search } = req.query;
    const where = { role: 'buyer' };
    if (search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } }
      ];
    }
    const buyers = await db.User.findAll({
      where,
      attributes: [
        'id', 'email', 'full_name', 'role', 'phone', 'created_at',
        'first_name', 'middle_name', 'last_name', 'extension_name',
        'phone2', 'birthdate', 'address', 'photo_url'
      ],
      order: [['full_name', 'ASC']]
    });
    res.json(buyers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.archiveUser = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role === 'admin') return res.status(403).json({ error: 'Cannot archive admin accounts' });
    await user.update({ archived: true });
    res.json({ message: 'User archived' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.restoreUser = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    await user.update({ archived: false });
    res.json({ message: 'User restored' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    await user.update({ role: req.body.role });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const [users, listings, transactions, inquiries] = await Promise.all([
      db.User.count(),
      db.LandListing.count(),
      db.Transaction.count(),
      db.Inquiry.count()
    ]);

    const totalSales = await db.Transaction.sum('amount', { where: { status: 'verified' } }) || 0;
    const pendingListings = await db.LandListing.count({ where: { is_verified: false } });

    res.json({
      users,
      listings,
      verifiedListings: await db.LandListing.count({ where: { is_verified: true } }),
      pendingListings,
      transactions,
      totalSales,
      inquiries
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getSalesReport = async (req, res) => {
  try {
    const transactions = await db.Transaction.findAll({
      where: { status: 'verified' },
      include: [
        { model: db.LandListing, as: 'listing', attributes: ['id', 'title'] },
        { model: db.User, as: 'buyer', attributes: ['id', 'full_name', 'photo_url'] },
        { model: db.User, as: 'seller', attributes: ['id', 'full_name', 'photo_url'] }
      ],
      order: [['created_at', 'DESC']]
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.archiveListing = async (req, res) => {
  try {
    const listing = await db.LandListing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    await listing.update({ archived: true });
    res.json({ message: 'Listing archived' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.restoreListing = async (req, res) => {
  try {
    const listing = await db.LandListing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    await listing.update({ archived: false });
    res.json({ message: 'Listing restored' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
