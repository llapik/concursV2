import { useEffect, useRef } from 'react';
import { Braces, Check, CodeXml } from 'lucide-react';
import bot from '../assets/bot.webp';

export default function LabBot() {
  const scene = useRef(null);
  useEffect(() => {
    const element = scene.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function track(event) {
      if (reduced.matches || event.pointerType === 'touch') return;
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      element.style.setProperty('--x', x);
      element.style.setProperty('--y', y);
    }
    function scroll() {
      const distance = reduced.matches ? 0 : Math.min(500, window.scrollY);
      element.style.setProperty('--drift', distance * 0.12 + 'px');
    }
    scroll();
    window.addEventListener('pointermove', track);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', track);
      window.removeEventListener('scroll', scroll);
    };
  }, []);

  return (
    <div className="scene" aria-hidden="true" ref={scene}>
      <div className="orbit"><i /><i /></div>
      <div className="orbit second"><i /></div>
      <div className="dust" />
      <div className="model"><img src={bot} fetchPriority="high" alt="" /></div>
      <div className="float code"><span><CodeXml /></span></div>
      <div className="float tick"><span><Check /></span></div>
      <div className="float braces"><span><Braces /></span></div>
    </div>
  );
}
