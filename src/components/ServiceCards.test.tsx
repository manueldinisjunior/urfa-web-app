// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ServiceCards from './ServiceCards';

describe('service card rotation', () => {
  let container: HTMLDivElement;
  let root: Root;
  let intersect: IntersectionObserverCallback;
  let motionChanged: () => void;
  let reducedMotion: boolean;
  let hidden: boolean;
  const disconnect = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    reducedMotion = false;
    hidden = false;
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback) { intersect = callback; }
      observe() {}
      disconnect = disconnect;
    });
    vi.stubGlobal('matchMedia', () => ({
      get matches() { return reducedMotion; },
      addEventListener: (_: string, callback: () => void) => { motionChanged = callback; },
      removeEventListener: vi.fn(),
    }));
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    disconnect.mockClear();
  });

  const mount = () => act(() => root.render(<ServiceCards />));
  const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  const setInView = (isIntersecting: boolean) => act(() => intersect(
    [{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver,
  ));
  const frontImage = () => container.querySelector('.is-front img')?.getAttribute('src');
  const click = (selector: string) => act(() => container.querySelector<HTMLButtonElement>(selector)!.click());

  it('waits until visible, changes after 3 seconds, then loops every 4 seconds', () => {
    mount();
    const first = frontImage();
    advance(10000);
    expect(frontImage()).toBe(first);
    setInView(true);
    advance(2999);
    expect(frontImage()).toBe(first);
    advance(1);
    expect(frontImage()).not.toBe(first);
    advance(3999);
    expect(frontImage()).not.toBe(first);
    advance(1);
    expect(frontImage()).toBe(first);
    advance(4000);
    expect(frontImage()).not.toBe(first);
  });

  it('pauses and resumes using the rotation control', () => {
    mount();
    setInView(true);
    const first = frontImage();
    click('[aria-label="Bildwechsel pausieren"]');
    advance(20000);
    expect(frontImage()).toBe(first);
    click('[aria-label="Bildwechsel starten"]');
    advance(3000);
    expect(frontImage()).not.toBe(first);
  });

  it('starts paused for reduced motion while retaining manual navigation', () => {
    reducedMotion = true;
    mount();
    setInView(true);
    const first = frontImage();
    advance(20000);
    expect(frontImage()).toBe(first);
    expect(container.querySelector('[aria-label="Bildwechsel starten"]')).not.toBeNull();
    click('.is-front');
    expect(frontImage()).not.toBe(first);
    advance(20000);
    expect(frontImage()).not.toBe(first);
  });

  it('stops outside the viewport and while the document is hidden', () => {
    mount();
    setInView(true);
    advance(3000);
    const current = frontImage();
    setInView(false);
    advance(20000);
    expect(frontImage()).toBe(current);
    setInView(true);
    act(() => {
      hidden = true;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    advance(20000);
    expect(frontImage()).toBe(current);
    act(() => {
      hidden = false;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    advance(4000);
    expect(frontImage()).not.toBe(current);
  });

  it('keeps the focused card stable until rotation is explicitly resumed', () => {
    mount();
    setInView(true);
    act(() => container.querySelector<HTMLButtonElement>('.is-front')!.focus());
    const current = frontImage();
    advance(20000);
    expect(frontImage()).toBe(current);
    click('[aria-label="Bildwechsel starten"]');
    advance(3000);
    expect(frontImage()).not.toBe(current);
  });

  it('honors changes to the motion preference and clears timers on unmount', () => {
    mount();
    setInView(true);
    act(() => { reducedMotion = true; motionChanged(); });
    advance(20000);
    expect(container.querySelector('[aria-label="Bildwechsel starten"]')).not.toBeNull();
    act(() => { reducedMotion = false; motionChanged(); });
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    act(() => root.render(null));
    expect(vi.getTimerCount()).toBe(0);
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
