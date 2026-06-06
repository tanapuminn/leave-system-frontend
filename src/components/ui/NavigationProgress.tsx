'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function NavigationProgress() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  // Hide bar when navigation completes
  useEffect(() => {
    setVisible(false);
  }, [pathname]);

  // Show bar on any internal link click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const a = (e.target as HTMLElement).closest('a[href]') as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute('href') ?? '';
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto') || a.target === '_blank') return;
      if (href === pathname) return;
      setVisible(true);
    }
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] h-0.5 bg-blue-100">
      <div className="h-full bg-blue-500 nav-progress-bar" />
    </div>
  );
}
