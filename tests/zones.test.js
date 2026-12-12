import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DELIVERY_ZONES,
  autoDetectDeliveryZoneFromAddress,
  registerCustomDeliveryZones
} from '../src/modules/zones.js';

test('built-in express_tbd zone defaults to WhatsApp TBD pricing', () => {
  assert.ok(DELIVERY_ZONES.express_tbd);
  assert.equal(DELIVERY_ZONES.express_tbd.type, 'express');
  assert.equal(DELIVERY_ZONES.express_tbd.fee, 0);
  assert.equal(DELIVERY_ZONES.express_tbd.priceTbd, true);
  assert.equal(DELIVERY_ZONES.express_tbd.isExpress, true);
});

test('registerCustomDeliveryZones registers Lagos, Interstate, and Express zones', () => {
  registerCustomDeliveryZones([
    { id: 'custom_lagos_test', name: 'Ikoyi Test', type: 'lagos', fee: 4200 },
    { id: 'custom_interstate_test', name: 'Uyo Test', type: 'interstate', fee: 5000, doorstepFee: 7500 },
    { id: 'custom_express_fixed', name: 'Lekki Same-Day', type: 'express', fee: 6500 },
    { id: 'custom_express_tbd', name: 'Abuja Air', type: 'express', fee: 0 }
  ]);

  assert.equal(DELIVERY_ZONES.custom_lagos_test.type, 'lagos');
  assert.equal(DELIVERY_ZONES.custom_lagos_test.fee, 4200);

  assert.equal(DELIVERY_ZONES.custom_interstate_test.type, 'interstate');
  assert.equal(DELIVERY_ZONES.custom_interstate_test.parkFee, 5000);
  assert.equal(DELIVERY_ZONES.custom_interstate_test.doorstepFee, 7500);

  assert.equal(DELIVERY_ZONES.custom_express_fixed.type, 'express');
  assert.equal(DELIVERY_ZONES.custom_express_fixed.fee, 6500);
  assert.equal(DELIVERY_ZONES.custom_express_fixed.priceTbd, false);

  assert.equal(DELIVERY_ZONES.custom_express_tbd.type, 'express');
  assert.equal(DELIVERY_ZONES.custom_express_tbd.fee, 0);
  assert.equal(DELIVERY_ZONES.custom_express_tbd.priceTbd, true);

  // Re-registering empty list removes custom zones while keeping built-in zones
  registerCustomDeliveryZones([]);
  assert.equal(DELIVERY_ZONES.custom_lagos_test, undefined);
  assert.equal(DELIVERY_ZONES.custom_express_tbd, undefined);
  assert.ok(DELIVERY_ZONES.express_tbd);
  assert.equal(autoDetectDeliveryZoneFromAddress('12 Admiralty Way, Lekki Phase 1', 'Lagos'), 'lagos_island_core');
});
