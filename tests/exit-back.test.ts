import assert from 'node:assert/strict';
import test from 'node:test';
import { createExitGuard } from '../src/core/capacitor-back';

test('Back lần 1 hiện nhắc nhở, lần 2 trong 2.5s thoát app', () => {
  let time = 1000;
  let exits = 0;
  const warns: boolean[] = [];
  const guard = createExitGuard({
    windowMs: 2500,
    now: () => time,
    onWarn: (show) => warns.push(show),
    onExit: () => {
      exits += 1;
    },
  });

  guard.press();
  assert.equal(exits, 0);
  assert.deepEqual(warns, [true]);

  time += 1200;
  guard.press();
  assert.equal(exits, 1);
  assert.deepEqual(warns, [true, false]);
});

test('Back lần 2 sau khi hết 2.5s chỉ nhắc lại, không thoát app', () => {
  let time = 1000;
  let exits = 0;
  const guard = createExitGuard({
    windowMs: 2500,
    now: () => time,
    onWarn: () => {},
    onExit: () => {
      exits += 1;
    },
  });

  guard.press();
  time += 3000;
  guard.press();
  assert.equal(exits, 0);
  guard.reset();
});

test('Back hoạt động đúng ngay cả khi đồng hồ bắt đầu từ 0', () => {
  let time = 0;
  let exits = 0;
  const guard = createExitGuard({
    windowMs: 2500,
    now: () => time,
    onWarn: () => {},
    onExit: () => {
      exits += 1;
    },
  });

  guard.press();
  time = 1000;
  guard.press();
  assert.equal(exits, 1);
});
