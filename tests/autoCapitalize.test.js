import test from 'node:test';
import assert from 'node:assert/strict';
import { capitalizeWords, capitalizeSentences } from '../src/modules/autoCapitalize.js';

test('capitalizeWords capitalizes every word while preserving uppercase acronyms', () => {
  assert.equal(capitalizeWords('amaka okafor'), 'Amaka Okafor');
  assert.equal(capitalizeWords('12 admiralty way, lekki phase 1'), '12 Admiralty Way, Lekki Phase 1');
  assert.equal(capitalizeWords('victoria island (vi), lagos'), 'Victoria Island (Vi), Lagos');
  assert.equal(capitalizeWords('ikeja GRA, FCT'), 'Ikeja GRA, FCT');
});

test('capitalizeSentences capitalizes sentence starts without altering mid-sentence caps', () => {
  assert.equal(capitalizeSentences('happy birthday babe! hope you love it.'), 'Happy birthday babe! Hope you love it.');
  assert.equal(capitalizeSentences('call at the gate. ask for VI security'), 'Call at the gate. Ask for VI security');
  assert.equal(capitalizeSentences('first line\nsecond line'), 'First line\nSecond line');
});
