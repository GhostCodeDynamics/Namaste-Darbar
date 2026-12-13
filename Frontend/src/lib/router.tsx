import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

function normalizePath(path: string): string {
  return path.replace(/\/+$/, '') || '/';
}

export function currentPath(): string {
  return normalizePath(window.location.pathname);
}

/** Minimal SPA route hook - listens to browser navigation + our Link helper. */
export function useRoute(): string {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return path;
}

function scrollToHash(hash: string, attempt = 0) {
  const id = hash.slice(1);
  if (!id) return;
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  if (attempt < 8) {
    window.requestAnimationFrame(() => scrollToHash(hash, attempt + 1));
  }
}

export function navigate(to: string) {
  const url = new URL(to, window.location.origin);
  window.history.pushState({}, '', url.pathname + url.search + url.hash);
  window.dispatchEvent(new PopStateEvent('popstate'));
  if (url.hash) {
    window.requestAnimationFrame(() => scrollToHash(url.hash));
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

/**
 * Anchor that stays a normal link (right click, new tab, SEO) but navigates
 * client-side for same-origin page changes.
 */
export function Link({ href, onClick, children, ...rest }: LinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0 ||
      rest.target === '_blank'
    ) {
      return;
    }
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return;

    const samePath = normalizePath(url.pathname) === currentPath();
    if (samePath && url.hash) {
      // Let the browser handle in-page hash scrolling.
      return;
    }

    event.preventDefault();
    if (!samePath || window.location.hash) {
      window.history.pushState({}, '', url.pathname + url.search + url.hash);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    if (url.hash) {
      window.requestAnimationFrame(() => scrollToHash(url.hash));
    } else if (!samePath) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
