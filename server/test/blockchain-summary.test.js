const test = require('node:test');
const assert = require('node:assert/strict');
const Block = require('../blockchain/Block');

const modelPath = require.resolve('../models');
let storedBlocks = [];
require.cache[modelPath] = {
  id: modelPath,
  filename: modelPath,
  loaded: true,
  exports: { Block: { findAll: async () => storedBlocks }, Transaction: {} }
};

const { getSummary } = require('../controllers/blockchainController');

async function summary() {
  const result = {};
  await getSummary({}, {
    json(body) { result.body = body; return this; },
    status(code) { result.status = code; return this; }
  });
  return result;
}

test('summary reports empty, valid, and tampered ledgers without creating blocks', async () => {
  storedBlocks = [];
  assert.deepEqual((await summary()).body, { valid: null, chainLength: 0 });

  const genesis = new Block(0, 1700000000000, { message: 'Genesis Block' }, '0');
  const next = new Block(1, 1700000001000, { transaction: 42 }, genesis.hash);
  const row = (block) => ({ index: block.index, timestamp: new Date(block.timestamp), transaction_data: JSON.stringify(block.transactionData), previous_hash: block.previousHash, hash: block.hash, nonce: block.nonce });
  storedBlocks = [row(genesis), row(next)];
  assert.deepEqual((await summary()).body, { valid: true, chainLength: 2 });

  storedBlocks[1].transaction_data = JSON.stringify({ transaction: 43 });
  assert.deepEqual((await summary()).body, { valid: false, chainLength: 2 });
});
