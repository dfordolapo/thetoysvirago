import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveToastType, getToastIconSvg } from '../src/modules/toastHelper.js';
import { resolveColorHex, isLightColor, formatColorName } from '../src/modules/colorResolver.js';

test('resolveToastType classifies warning, info, and success messages', () => {
  assert.equal(resolveToastType('Please enter Customer Name', false), 'warning');
  assert.equal(resolveToastType('Uploading directly to Supabase...', true, 'info'), 'info');
  assert.equal(resolveToastType('Product saved', true), 'success');
  assert.ok(getToastIconSvg('warning').includes('<svg'));
  assert.ok(getToastIconSvg('success').includes('<svg'));
});

test('colorResolver resolves hex values, light checks, and formatting', () => {
  assert.equal(resolveColorHex('Black'), '#0c0c0e');
  assert.equal(resolveColorHex('Rose'), '#fb7185');
  assert.equal(isLightColor('#ffffff'), true);
  assert.equal(isLightColor('#000000'), false);
  assert.equal(formatColorName('rose gold'), 'Rose Gold');
});
