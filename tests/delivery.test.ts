/**
 * お届け予定日（app/lib/delivery.ts）のテスト。
 * 実行: npm test（node --test）
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DELIVERY_WINDOWS, formatDeliveryWindow} from '../app/lib/delivery.ts';

test('12/18（日本時間）の注文は 通常1/22〜25・お急ぎ1/4〜7', () => {
  const now = new Date('2026-12-18T12:00:00+09:00');
  assert.equal(formatDeliveryWindow(now, DELIVERY_WINDOWS.standard), '1/22〜25');
  assert.equal(formatDeliveryWindow(now, DELIVERY_WINDOWS.express), '1/4〜7');
});

test('日本時間で数える（UTCではまだ前日の深夜0時30分）', () => {
  const now = new Date('2026-12-18T00:30:00+09:00'); // UTC 12/17 15:30
  assert.equal(formatDeliveryWindow(now, DELIVERY_WINDOWS.standard), '1/22〜25');
});

test('月をまたぐときは終わりの日にも月を付ける', () => {
  const now = new Date('2026-12-26T12:00:00+09:00');
  assert.equal(formatDeliveryWindow(now, DELIVERY_WINDOWS.standard), '1/30〜2/2');
});
