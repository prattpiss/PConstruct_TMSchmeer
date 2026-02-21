/* ============================================================
   APP ROOT — Theme Provider + Shell
   ============================================================ */

import { useEffect } from 'react';
import { Shell } from './shell/layout/Shell';
import { useThemeStore } from './stores';

function App() {
  const themeId = useThemeStore((s) => s.themeId);
  const density = useThemeStore((s) => s.density);
  const fontSize = useThemeStore((s) => s.fontSize);
  const viewportMode = useThemeStore((s) => s.viewportMode);

  // Apply theme + density + viewport as data-attributes on root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', themeId);
    root.setAttribute('data-density', density);
    root.setAttribute('data-viewport', viewportMode);
    root.style.setProperty('--font-size-base', `${fontSize}px`);
  }, [themeId, density, fontSize, viewportMode]);

  return <Shell />;
}

export default App;
