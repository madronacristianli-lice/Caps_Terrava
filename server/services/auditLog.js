const db = require('../models');
const { AsyncLocalStorage } = require('async_hooks');
const { randomUUID } = require('crypto');
const context = new AsyncLocalStorage();
exports.context = context;
exports.startRequest = (req, res, next) => context.run({ id: randomUUID(), req }, next);
exports.logActivity = async ({ user = null, action, module, description, status = 'success', metadata = null }) => {
  try {
    const current = context.getStore();
    const actor = user || current?.req?.user;
    return await db.AuditLog.create({
      user_id: actor?.id ?? null, user_name: actor?.full_name ?? null, user_role: actor?.role ?? null,
      action, module, description, status,
      metadata: { ...(metadata || {}), ...(current ? { request_id: current.id } : {}) }
    });
  } catch (error) {
    console.error('Audit log write failed:', error.message);
    return null;
  }
};
