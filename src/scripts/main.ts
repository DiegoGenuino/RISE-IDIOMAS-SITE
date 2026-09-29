import { initAudience } from './audience';
import { initBurst } from './burst';
import { initBentoSlot } from './bentoSlot';
import { initMethodology } from './methodology';
import { initModals } from './modals';
import { initNav } from './nav';
import { initPricing } from './pricing';
import { initReveal } from './reveal';
import { initQuotes } from './quotes';
import { initSpotlight } from './spotlight';
import { initTextReveal } from './textReveal';
import { initSmoothScroll } from './smoothScroll';

function initGlobeWhenIdle(): void {
  const start = () => {
    // Three.js e o modelo 3D ficam fora do bundle crítico da Hero.
    void import('./globe').then(({ initGlobe }) => initGlobe()).catch(() => undefined);
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(start, { timeout: 1200 });
    return;
  }

  window.setTimeout(start, 650);
}

/**
 * Ponto de entrada da home.
 *
 * Ordem importa: o scroll suave tem de existir antes das cenas que dependem do
 * ScrollTrigger, e o seletor de perfil antes da revelação (troca de conteúdo
 * altera alturas e o observer precisa das medidas finais).
 */
export function initHome(): void {
  initAudience();
  initSmoothScroll();
  initNav();
  initGlobeWhenIdle();
  initModals();
  initPricing();
  initSpotlight();
  initMethodology();
  initQuotes();
  initBurst();
  initReveal();
  initBentoSlot();
  void initTextReveal();
}
