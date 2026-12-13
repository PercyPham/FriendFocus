import { createRoot, Root } from 'react-dom/client';
import overlayStyles from '../../shared/styles/overlay.css?inline';
import FeedControls from './FeedControls';

interface ShadowRootContext {
  shadowRoot: ShadowRoot;
  container: HTMLDivElement;
  reactRoot: Root;
  stopThemeSync: () => void;
}

let currentContext: ShadowRootContext | null = null;

const createShadowRoot = (): ShadowRootContext => {
  // Create container element
  const container = document.createElement('div');
  container.id = 'friendfocus-feed-controls-root';
  container.style.cssText =
    'all: initial; position: fixed; z-index: 2147483647; pointer-events: none;';
  document.body.appendChild(container);

  // Attach Shadow DOM
  const shadowRoot = container.attachShadow({ mode: 'open' });

  // Inject Tailwind styles into Shadow DOM
  const styleSheet = document.createElement('style');
  styleSheet.textContent = overlayStyles;
  shadowRoot.appendChild(styleSheet);

  // Create mount point for React
  const mountPoint = document.createElement('div');
  mountPoint.style.cssText = 'pointer-events: auto;';
  shadowRoot.appendChild(mountPoint);

  // Create React root
  const reactRoot = createRoot(mountPoint);

  const stopThemeSync = syncTheme(container);

  return { shadowRoot, container, reactRoot, stopThemeSync };
};

const FB_DARK_CLASS = '__fb-dark-mode';
const FB_LIGHT_CLASS = '__fb-light-mode';

// Facebook's own theme setting wins; without its class, follow the browser
const resolveTheme = (systemDark: MediaQueryList): 'light' | 'dark' => {
  const { classList } = document.documentElement;
  if (classList.contains(FB_DARK_CLASS)) return 'dark';
  if (classList.contains(FB_LIGHT_CLASS)) return 'light';
  return systemDark.matches ? 'dark' : 'light';
};

const syncTheme = (container: HTMLElement) => {
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    container.dataset.ffTheme = resolveTheme(systemDark);
  };
  apply();

  const observer = new MutationObserver(apply);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  systemDark.addEventListener('change', apply);
  return () => {
    observer.disconnect();
    systemDark.removeEventListener('change', apply);
  };
};

const ensureShadowRoot = (): ShadowRootContext => {
  if (!currentContext) {
    currentContext = createShadowRoot();
  }
  return currentContext;
};

const cleanupShadowRoot = () => {
  if (currentContext) {
    currentContext.stopThemeSync();
    currentContext.reactRoot.unmount();
    currentContext.container.remove();
    currentContext = null;
  }
};

export const showFeedControls = (): void => {
  if (currentContext) return;
  ensureShadowRoot().reactRoot.render(<FeedControls />);
};

export const hideFeedControls = (): void => {
  cleanupShadowRoot();
};
