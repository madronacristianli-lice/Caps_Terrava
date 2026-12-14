const express = require('express');
const router = express.Router();
const { getSummary, validate, getChain, getContract } = require('../controllers/blockchainController');
const { authenticate, authorize, requireLedgerAccess } = require('../middleware/auth');

router.use(authenticate, authorize('admin'));
router.get('/summary', getSummary);
router.use(requireLedgerAccess);

router.get('/validate', validate);
router.get('/chain', getChain);
router.get('/contract', getContract);

module.exports = router;
