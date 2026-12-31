import { TestBed } from '@angular/core/testing';

import { DialogService } from './dialog.service';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  it('shows, de-duplicates and dismisses toasts', () => {
    const t = TestBed.inject(ToastService);
    t.error('Boom');
    t.error('Boom');
    expect(t.toasts().length).toBe(1);
    t.dismiss(t.toasts()[0].id);
    expect(t.toasts().length).toBe(0);
  });
});

describe('DialogService', () => {
  it('confirm resolves true on accept and false on cancel', async () => {
    const d = TestBed.inject(DialogService);
    const yes = d.confirm({ title: 'Sure?' });
    d.accept();
    expect(await yes).toBeTrue();
    const no = d.confirm({ title: 'Sure?' });
    d.cancel();
    expect(await no).toBeFalse();
    expect(d.current()).toBeNull();
  });

  it('prompt resolves the trimmed text, or null when cancelled or empty', async () => {
    const d = TestBed.inject(DialogService);
    const a = d.prompt({ title: 'Name' });
    d.accept('  About  ');
    expect(await a).toBe('About');
    const b = d.prompt({ title: 'Name' });
    d.accept('   ');
    expect(await b).toBeNull();
    const c = d.prompt({ title: 'Name' });
    d.cancel();
    expect(await c).toBeNull();
  });
});
