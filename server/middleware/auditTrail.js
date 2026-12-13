const { logActivity } = require('../services/auditLog');

// Never log request bodies, query strings, credentials, or free-form paths.
const modules = new Set(['admin', 'listings', 'transactions', 'inquiries', 'installments', 'blockchain', 'auth']);
const actions = { POST: 'created', PUT: 'updated', PATCH: 'updated', DELETE: 'deleted' };
module.exports = (req, res, next) => {
  const parts = req.path.split('/').filter(Boolean);
  const module = parts[1];
  if (parts[0] !== 'api' || !modules.has(module) || !actions[req.method]) return next();
  if (module === 'auth' && !['password', 'profile', 'blockchain-ledger'].includes(parts[2])) return next();
  const safePath = parts.slice(2).map(part => /^\d+$/.test(part) ? `#${part}` : (/^[a-z-]+$/.test(part) ? part : '[id]')).join(' / ');
  let entityId = null;
  const originalJson = res.json;
  res.json = function(body) {
    const candidate = body && typeof body === 'object' ? (body.id || body.user?.id) : null;
    if (/^\d+$/.test(String(candidate || ''))) entityId = Number(candidate);
    return originalJson.call(this, body);
  };
  res.once('finish', () => {
    if (!req.user) return;
    const status = res.statusCode < 400 ? 'success' : ([401,403].includes(res.statusCode) ? 'denied' : 'failure');
    let action = actions[req.method];
    let description = `${module}: ${safePath || module}${entityId ? ` #${entityId}` : ''}`;
    if (module === 'transactions' && req.method === 'POST') { action = 'payment_recorded'; description = `Payment transaction${entityId ? ` #${entityId}` : ''} processed`; }
    if (module === 'listings' && String(req.body?.is_verified) === 'true' && status === 'success') { action = 'approved'; description = `Listing ${safePath} approved`; }
    if (module === 'admin' && parts[2] === 'sellers' && req.method === 'POST') { action = 'account_created'; description = `Seller account${entityId ? ` #${entityId}` : ''} created`; }
    if (module === 'admin' && ['archive', 'restore', 'role'].includes(parts[4])) { action = parts[4] === 'role' ? 'role_changed' : parts[4]; description = `Admin ${parts[4]}: ${safePath}`; }
    void logActivity({ user: req.user, action, module, description, status, metadata: { status_code: res.statusCode, entity_id: entityId } });
  });
  next();
};
