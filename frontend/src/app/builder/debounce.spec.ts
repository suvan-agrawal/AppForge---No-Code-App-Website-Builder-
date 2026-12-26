import { fakeAsync, tick } from '@angular/core/testing';

import { Debounce } from './debounce';

describe('Debounce', () => {
  it('runs once after the last schedule call', fakeAsync(() => {
    let calls = 0;
    const d = new Debounce(1000, () => calls++);
    d.schedule();
    tick(600);
    d.schedule(); // restarts the countdown
    tick(600);
    expect(calls).toBe(0);
    tick(400);
    expect(calls).toBe(1);
    expect(d.pending).toBeFalse();
  }));

  it('does not run after cancel', fakeAsync(() => {
    let calls = 0;
    const d = new Debounce(1000, () => calls++);
    d.schedule();
    expect(d.pending).toBeTrue();
    d.cancel();
    tick(2000);
    expect(calls).toBe(0);
  }));
});
