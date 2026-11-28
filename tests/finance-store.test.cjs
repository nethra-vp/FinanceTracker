// Runtime validation coverage for lending balances and transaction rules.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const test = require('node:test');
const ts = require('typescript');

const sourcePath = path.resolve('src/context/finance-store.tsx');
const source = fs.readFileSync(sourcePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const financeModule = new Module(sourcePath, module);
financeModule.filename = sourcePath;
financeModule.paths = Module._nodeModulePaths(path.dirname(sourcePath));
financeModule._compile(compiled, sourcePath);

const {
  dateInputValue,
  maximumRepaymentPaise,
  outstandingFor,
  toPaise,
  transactionTimestamp,
  validateTransactionChange,
  validateTransactionDeletion,
} = financeModule.exports;

function transaction(id, personId, type, amountPaise) {
  return { id, personId, type, amountPaise, description: '', createdAt: '2026-11-27T12:00:00.000Z' };
}

function proposed(type, amountPaise, personId = 'person-a', id) {
  return { id, personId, type, amountPaise, description: '' };
}

test('parses valid INR values and rejects invalid or unsafe amounts', () => {
  assert.equal(toPaise('100'), 10000);
  assert.equal(toPaise('100.50'), 10050);
  assert.equal(toPaise('.50'), 50);
  for (const invalid of ['0', '-1', '1.001', 'one hundred', '90071992547410']) {
    assert.equal(toPaise(invalid), null, `expected ${invalid} to be rejected`);
  }
});

test('validates and formats transaction dates', () => {
  assert.match(transactionTimestamp('2026-11-27'), /^2026-11-27T/);
  assert.equal(transactionTimestamp('2026-02-30'), null);
  assert.equal(transactionTimestamp('27-11-2026'), null);
  assert.match(dateInputValue('2026-11-27T12:00:00.000Z'), /^\d{4}-\d{2}-\d{2}$/);
});

test('keeps receivable and payable balances separate per person', () => {
  const transactions = [
    transaction('lent', 'person-a', 'lent', 100000),
    transaction('borrowed', 'person-a', 'borrowed', 80000),
    transaction('received', 'person-a', 'repaymentReceived', 40000),
    transaction('made', 'person-a', 'repaymentMade', 20000),
  ];
  assert.deepEqual(outstandingFor(transactions, 'person-a'), {
    receivablePaise: 60000,
    payablePaise: 60000,
  });
  assert.deepEqual(outstandingFor(transactions, 'person-b'), {
    receivablePaise: 0,
    payablePaise: 0,
  });
});

test('caps Repayment Received to remaining lent amount', () => {
  const transactions = [
    transaction('lent', 'person-a', 'lent', 100000),
    transaction('received', 'person-a', 'repaymentReceived', 40000),
  ];
  assert.equal(maximumRepaymentPaise(transactions, 'person-a', 'repaymentReceived'), 60000);
  assert.equal(validateTransactionChange(transactions, proposed('repaymentReceived', 60000)).valid, true);
  assert.equal(validateTransactionChange(transactions, proposed('repaymentReceived', 60001)).valid, false);
});

test('allows Repayment Made overpayment and reports negative payable', () => {
  const transactions = [
    transaction('borrowed', 'person-a', 'borrowed', 30000),
    transaction('made', 'person-a', 'repaymentMade', 20000),
  ];
  assert.equal(validateTransactionChange(transactions, proposed('repaymentMade', 40000)).valid, true);
  assert.deepEqual(outstandingFor([
    ...transactions,
    transaction('overpayment', 'person-a', 'repaymentMade', 20000),
  ], 'person-a'), {
    receivablePaise: 0,
    payablePaise: -10000,
  });
});

test('editing excludes the original and validates changed type and person', () => {
  const transactions = [
    transaction('lent', 'person-a', 'lent', 100000),
    transaction('received', 'person-a', 'repaymentReceived', 40000),
  ];
  assert.equal(validateTransactionChange(transactions, proposed('repaymentReceived', 100000, 'person-a', 'received')).valid, true);
  assert.equal(validateTransactionChange(transactions, proposed('repaymentReceived', 100001, 'person-a', 'received')).valid, false);
  assert.equal(validateTransactionChange(transactions, proposed('borrowed', 20000, 'person-b', 'received')).valid, true);
  assert.equal(validateTransactionChange(transactions, proposed('repaymentReceived', 1000, 'person-b', 'received')).valid, false);
});

test('blocks principal deletion that leaves received repayments above lent principal', () => {
  const transactions = [
    transaction('lent-1', 'person-a', 'lent', 100000),
    transaction('lent-2', 'person-a', 'lent', 50000),
    transaction('received', 'person-a', 'repaymentReceived', 120000),
  ];
  assert.equal(validateTransactionDeletion(transactions, 'lent-2').valid, false);
  assert.equal(validateTransactionDeletion(transactions, 'received').valid, true);
});

test('blocks borrowed principal deletion that leaves repayments made above borrowed principal', () => {
  const transactions = [
    transaction('borrowed', 'person-a', 'borrowed', 50000),
    transaction('made', 'person-a', 'repaymentMade', 70000),
  ];
  assert.equal(validateTransactionDeletion(transactions, 'borrowed').valid, false);
  assert.equal(validateTransactionDeletion(transactions, 'made').valid, true);
});
