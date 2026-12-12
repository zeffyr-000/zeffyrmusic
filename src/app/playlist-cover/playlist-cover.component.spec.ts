import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { getTranslocoTestingProviders } from '../transloco-testing';
import { PlaylistCoverComponent } from './playlist-cover.component';

describe('PlaylistCoverComponent', () => {
  let component: PlaylistCoverComponent;
  let fixture: ComponentFixture<PlaylistCoverComponent>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlaylistCoverComponent],
      providers: [
        getTranslocoTestingProviders({
          translocoConfig: { availableLangs: ['en', 'fr'], defaultLang: 'fr' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PlaylistCoverComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('title', 'Noël en chansons');
    fixture.componentRef.setInput('family', 'moments');
    fixture.componentRef.setInput('pictogram', 'sapin');
    fixture.componentRef.setInput('tone', 0);
    fixture.detectChanges();
    host = fixture.nativeElement;
  });

  it('should expose the title as an image label', () => {
    expect(host.getAttribute('role')).toBe('img');
    expect(host.getAttribute('aria-label')).toBe('Noël en chansons');
    expect(host.getAttribute('aria-hidden')).toBeNull();
  });

  it('should be hidden from assistive tech when decorative', () => {
    fixture.componentRef.setInput('decorative', true);
    fixture.detectChanges();
    expect(host.getAttribute('role')).toBeNull();
    expect(host.getAttribute('aria-label')).toBeNull();
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });

  it('should drop its title only when it is written next to the cover', () => {
    expect(host.classList).not.toContain('cover-untitled');
    fixture.componentRef.setInput('untitled', true);
    fixture.detectChanges();
    expect(host.classList).toContain('cover-untitled');
  });

  it('should write its own label in place of the family name', () => {
    expect(host.querySelector('.cover-family-label')?.textContent).toBe('Moments');
    fixture.componentRef.setInput('label', 'L’artiste du mois');
    fixture.detectChanges();
    expect(host.querySelector('.cover-family-label')?.textContent).toBe('L’artiste du mois');
    expect(host.classList).toContain('cover-labelled');
  });

  it('should set the family colours as custom properties', () => {
    expect(host.style.getPropertyValue('--cover-bg').toLowerCase()).toBe('#9b1c2e');
    expect(host.style.getPropertyValue('--cover-accent').toLowerCase()).toBe('#f2c84b');
    expect(host.style.getPropertyValue('--cover-deep').toLowerCase()).toBe('#5e0f1b');
    expect(host.style.getPropertyValue('--cover-longest')).toBe('8');
  });

  it('should draw the pictogram shapes with resolved colours', () => {
    const paths = host.querySelectorAll('svg.cover-pictogram path');
    expect(paths).toHaveLength(component.shapes().length);
    expect(paths.length).toBeGreaterThan(0);
    expect(paths[0].getAttribute('d')).toBe(component.shapes()[0].d);
    expect(paths[0].getAttribute('class')).toContain('fill-');
  });

  it('should write the title, family and signature', () => {
    expect(host.querySelector('.cover-title')?.textContent?.trim()).toBe('Noël en chansons');
    expect(host.querySelector('.cover-family-label')?.textContent?.trim()).toBe('Moments');
    expect(host.querySelector('.cover-signature')).toBeTruthy();
    expect(host.querySelector('.cover-title-large')).toBeNull();
  });

  it('should use the large title for short titles', () => {
    fixture.componentRef.setInput('title', 'Disco');
    fixture.detectChanges();
    expect(host.querySelector('.cover-title-large')).toBeTruthy();
  });

  it('should fall back to a motif when the pictogram is unknown', () => {
    fixture.componentRef.setInput('pictogram', 'unknown');
    fixture.detectChanges();
    expect(component.visual()).toBe('motif');
    expect(host.querySelector('svg.cover-pictogram')).toBeNull();
    expect(host.querySelector(`.cover-motif-${component.motif()}`)).toBeTruthy();
  });

  it('should draw the photo when an image is given', () => {
    fixture.componentRef.setInput('imageUrl', 'https://example.com/photo.jpg');
    fixture.detectChanges();
    const img = host.querySelector<HTMLImageElement>('img.cover-photo');
    expect(img?.getAttribute('src')).toBe('https://example.com/photo.jpg');
    expect(img?.getAttribute('alt')).toBe('');
  });

  it('should add the logo on the share format', () => {
    expect(host.querySelector('.cover-brand')).toBeNull();
    fixture.componentRef.setInput('format', 'share');
    fixture.detectChanges();
    expect(host.classList).toContain('cover-share');
    expect(host.querySelector('.cover-brand')).toBeTruthy();
  });

  it('should drop the rounded corners for exported images', () => {
    fixture.componentRef.setInput('rounded', false);
    fixture.detectChanges();
    expect(host.classList).toContain('cover-flat');
  });
});
