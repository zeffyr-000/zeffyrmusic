import { isPlatformBrowser } from '@angular/common';
import {
  Directive,
  ElementRef,
  Renderer2,
  PLATFORM_ID,
  inject,
  input,
  effect,
  afterNextRender,
} from '@angular/core';
import { environment } from 'src/environments/environment';

@Directive({ selector: 'img[appDefaultImage]' })
export class DefaultImageDirective {
  private readonly el = inject(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly platformId = inject(PLATFORM_ID);

  readonly src = input<string>('');
  private readonly defaultImage: string;
  private readonly loadingImage: string;
  private readonly isBrowser: boolean;
  private currentSrc: string | null = null;
  private isLoading = false;
  private pendingSrc: string | null = null;

  constructor() {
    this.isBrowser = isPlatformBrowser(this.platformId);
    this.defaultImage = `${environment.URL_ASSETS}assets/img/default.jpg`;
    this.loadingImage = `${environment.URL_ASSETS}assets/img/loading.jpg`;

    // Set up fade-in transition on the host element
    if (this.isBrowser) {
      const el: HTMLImageElement = this.el.nativeElement;
      this.renderer.setStyle(el, 'transition', 'opacity 0.2s ease');

      // Already rendered by the server: hiding and reloading it would delay the largest paint
      this.currentSrc = el.getAttribute('src');
      if (this.currentSrc) {
        afterNextRender(() => this.watchServerImage(el));
      } else {
        this.renderer.setStyle(el, 'opacity', '0');
      }
    }

    effect(() => {
      const newSrc = this.src();
      if (!this.isBrowser) {
        this.renderer.setAttribute(this.el.nativeElement, 'src', newSrc || this.defaultImage);
        return;
      }

      if (!newSrc) {
        this.renderer.setAttribute(this.el.nativeElement, 'src', this.defaultImage);
        this.renderer.setStyle(this.el.nativeElement, 'opacity', '1');
        this.currentSrc = null;
        this.pendingSrc = null;
        return;
      }

      if (newSrc !== this.currentSrc) {
        if (this.isLoading) {
          // Queue the new src to load after current completes
          this.pendingSrc = newSrc;
        } else {
          this.currentSrc = newSrc;
          this.loadImage(newSrc);
        }
      }
    });
  }

  /** Falls back on the default image if the server-rendered one fails, now or before hydration */
  private watchServerImage(el: HTMLImageElement): void {
    const src = this.currentSrc;
    const showDefault = () => {
      if (src === this.currentSrc && !this.isLoading) {
        this.renderer.setAttribute(el, 'src', this.defaultImage);
      }
    };

    if (el.complete && el.naturalWidth === 0) {
      showDefault();
    } else {
      el.addEventListener('error', showDefault, { once: true });
    }
  }

  private loadImage(src: string) {
    this.isLoading = true;
    this.renderer.setAttribute(this.el.nativeElement, 'src', this.loadingImage);

    const img = new Image();
    img.src = src;
    img.onload = () => {
      this.handleLoadComplete(src);
    };
    img.onerror = () => {
      this.isLoading = false;
      this.renderer.setAttribute(this.el.nativeElement, 'src', this.defaultImage);
      this.renderer.setStyle(this.el.nativeElement, 'opacity', '1');
      this.processPendingSrc();
    };
  }

  private handleLoadComplete(src: string) {
    this.isLoading = false;
    // Only apply if this is still the current src (not superseded by pending)
    if (src === this.currentSrc) {
      this.renderer.setAttribute(this.el.nativeElement, 'src', src);
      this.renderer.setStyle(this.el.nativeElement, 'opacity', '1');
    }
    this.processPendingSrc();
  }

  private processPendingSrc() {
    if (this.pendingSrc && this.pendingSrc !== this.currentSrc) {
      const nextSrc = this.pendingSrc;
      this.pendingSrc = null;
      this.currentSrc = nextSrc;
      this.loadImage(nextSrc);
    }
  }
}
