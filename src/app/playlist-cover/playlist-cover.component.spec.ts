import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { PlaylistCoverComponent } from './playlist-cover.component';

describe('PlaylistCoverComponent', () => {
  let component: PlaylistCoverComponent;
  let fixture: ComponentFixture<PlaylistCoverComponent>;
  let host: HTMLElement;

  function set(name: string, value: unknown): void {
    fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PlaylistCoverComponent] }).compileComponents();
    fixture = TestBed.createComponent(PlaylistCoverComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('playlistId', 'annees-80');
    fixture.componentRef.setInput('title', 'Années 80');
    fixture.detectChanges();
    host = fixture.nativeElement;
  });

  it('should expose the title as an image label', () => {
    expect(host.getAttribute('role')).toBe('img');
    expect(host.getAttribute('aria-label')).toBe('Années 80');
    expect(host.getAttribute('aria-hidden')).toBeNull();
  });

  it('should be hidden from assistive tech when decorative', () => {
    set('decorative', true);
    expect(host.getAttribute('role')).toBeNull();
    expect(host.getAttribute('aria-label')).toBeNull();
    expect(host.getAttribute('aria-hidden')).toBe('true');
  });

  it('should show the drawing of the playlist with its colours', () => {
    const drawing = host.querySelector<HTMLImageElement>('img.cover-artwork');
    expect(drawing?.getAttribute('src')).toBe('assets/covers/art/annees-80.svg');
    expect(drawing?.getAttribute('alt')).toBe('');
    expect(host.style.getPropertyValue('--cover-text')).toBe(component.artwork().text);
    expect(host.style.getPropertyValue('--cover-shade')).toBe(component.artwork().shade);
  });

  it('should load the drawing when it comes into view, unless it is the main cover', () => {
    const drawing = host.querySelector('img.cover-artwork');
    expect(drawing?.getAttribute('loading')).toBe('lazy');
    set('priority', true);
    expect(drawing?.getAttribute('loading')).toBeNull();
    expect(drawing?.getAttribute('fetchpriority')).toBe('high');
  });

  it('should make room for two lines when the title is long or has a label', () => {
    expect(host.classList).not.toContain('cover-two-lines');
    set('title', 'Les poids lourds du rap');
    expect(host.classList).toContain('cover-two-lines');
    set('title', 'Jul');
    expect(host.classList).not.toContain('cover-two-lines');
    set('label', 'L’artiste du mois');
    expect(host.classList).toContain('cover-two-lines');
    expect(host.querySelector('.cover-label')?.textContent).toBe('L’artiste du mois');
  });

  it('should drop its title only when it is written next to the cover', () => {
    expect(host.classList).not.toContain('cover-untitled');
    set('untitled', true);
    expect(host.classList).toContain('cover-untitled');
  });

  it('should add the logo on the share format, dark on a light panel', () => {
    expect(host.querySelector('.cover-brand')).toBeNull();
    set('format', 'share');
    expect(host.classList).toContain('cover-share');
    expect(host.querySelector('.cover-brand')?.getAttribute('src')).toContain('logo_light');
    set('playlistId', 'pour-maman');
    expect(host.querySelector('.cover-brand')?.getAttribute('src')).toContain('logo_dark');
  });

  it('should drop the rounded corners for exported images', () => {
    set('rounded', false);
    expect(host.classList).toContain('cover-flat');
  });
});
