import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GoogleIdentityService } from './google-identity.service';

const scripts = () =>
  Array.from(document.head.querySelectorAll<HTMLScriptElement>('script[src*="gsi/client"]'));

function createService(platformId = 'browser'): GoogleIdentityService {
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platformId }] });
  return TestBed.inject(GoogleIdentityService);
}

describe('GoogleIdentityService', () => {
  beforeEach(() => vi.stubGlobal('google', undefined));

  afterEach(() => {
    scripts().forEach(script => script.remove());
    vi.unstubAllGlobals();
  });

  it('should add the script once for simultaneous calls', async () => {
    const service = createService();

    const calls = [service.load(), service.load()];
    expect(scripts()).toHaveLength(1);
    scripts()[0].dispatchEvent(new Event('load'));

    await expect(Promise.all(calls)).resolves.toEqual([true, true]);
  });

  it('should not add the script when Google is already there', async () => {
    vi.stubGlobal('google', { accounts: { id: {} } });

    await expect(createService().load()).resolves.toBe(true);
    expect(scripts()).toHaveLength(0);
  });

  it('should retry after a failure', async () => {
    const service = createService();

    const failed = service.load();
    scripts()[0].dispatchEvent(new Event('error'));
    await expect(failed).resolves.toBe(false);
    expect(scripts()).toHaveLength(0);

    void service.load();
    expect(scripts()).toHaveLength(1);
  });

  it('should do nothing on the server', async () => {
    await expect(createService('server').load()).resolves.toBe(false);
    expect(scripts()).toHaveLength(0);
  });
});
