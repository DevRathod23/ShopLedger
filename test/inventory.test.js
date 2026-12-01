const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function makeProduct(overrides) {
  return Object.assign({
    id: 7,
    sku: 'TEST-007',
    name: 'Test product',
    hsn: '1006',
    price: 10,
    stock: 5,
    reserved: 0
  }, overrides);
}

// Match the line-item fields assembled by routes/orders.js.
function lineItem(product, qty) {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: qty
  };
}

function snapshot(product) {
  return { stock: product.stock, reserved: product.reserved };
}

test('inventory.check allows exactly sellable stock and rejects more', function () {
  const product = makeProduct({ stock: 1, reserved: 0 });
  assert.equal(inventory.check([product], [lineItem(product, 1)]).ok, true);
  assert.equal(inventory.check([product], [lineItem(product, 2)]).ok, false);
  assert.equal(inventory.check([product], [lineItem(product, 0)]).ok, true);

  const partlyReserved = makeProduct({ id: 8, stock: 4, reserved: 3 });
  assert.equal(inventory.check([partlyReserved], [lineItem(partlyReserved, 1)]).ok, true);
});

test('orders.cancel restores pending order stock exactly once', function () {
  const product = makeProduct({ stock: 6, reserved: 2 });
  const db = { products: [product], orders: [], nextOrderId: 1001 };
  const item = lineItem(product, 1);
  const before = snapshot(product);

  inventory.reserve(db.products, [item]);
  const afterReserve = snapshot(product);
  const order = orders.add(db, { status: 'pending', paymentMode: 'cash', items: [item] });
  const cancelled = orders.cancel(db, order.id, 'test');
  const afterCancel = snapshot(product);
  const secondCancel = orders.cancel(db, order.id, 'test again');
  const afterSecondCancel = snapshot(product);

  assert.equal(cancelled.ok, true);
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ before, afterReserve, afterCancel, afterSecondCancel }, {
    before: { stock: 6, reserved: 2 },
    afterReserve: { stock: 5, reserved: 2 },
    afterCancel: { stock: 6, reserved: 2 },
    afterSecondCancel: { stock: 6, reserved: 2 }
  });
});

test('exact sellable quantity can be sold and a cancelled order restores it exactly once', function () {
  const product = makeProduct({ stock: 5, reserved: 2 });
  const db = { products: [product], orders: [], nextOrderId: 1001 };
  const item = lineItem(product, 3);
  const before = snapshot(product);
  const exactQuantityAllowed = inventory.check(db.products, [item]).ok;
  const overQuantityRejected = !inventory.check(db.products, [lineItem(product, 4)]).ok;

  inventory.reserve(db.products, [item]);
  const afterReserve = snapshot(product);
  const order = orders.add(db, { status: 'pending', paymentMode: 'cash', items: [item] });
  const firstCancel = orders.cancel(db, order.id, 'ticket test');
  const afterCancel = snapshot(product);
  const secondCancel = orders.cancel(db, order.id, 'duplicate ticket test');
  const afterSecondCancel = snapshot(product);

  assert.deepEqual({
    exactQuantityAllowed,
    overQuantityRejected,
    before,
    afterReserve,
    firstCancelOk: firstCancel.ok,
    afterCancel,
    secondCancelOk: secondCancel.ok,
    afterSecondCancel
  }, {
    exactQuantityAllowed: true,
    overQuantityRejected: true,
    before: { stock: 5, reserved: 2 },
    afterReserve: { stock: 2, reserved: 2 },
    firstCancelOk: true,
    afterCancel: { stock: 5, reserved: 2 },
    secondCancelOk: false,
    afterSecondCancel: { stock: 5, reserved: 2 }
  });
});
