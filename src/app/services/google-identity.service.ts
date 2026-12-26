import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, Service, inject } from '@angular/core';
import '../models/google-identity.model';

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';

/** Loads the Google sign-in script (100 KB) on first need rather than on every page. */
@Service()
export class GoogleIdentityService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private loading: Promise<boolean> | null = null;

  /** Resolves to false when the script cannot load (offline, content blocker): the next call retries. */
  load(): Promise<boolean> {
    if (!this.isBrowser) return Promise.resolve(false);
    if (typeof google !== 'undefined' && google.accounts?.id) return Promise.resolve(true);

    this.loading ??= new Promise<boolean>(resolve => {
      const script = this.document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        script.remove();
        this.loading = null;
        resolve(false);
      };
      this.document.head.appendChild(script);
    });
    return this.loading;
  }
}
