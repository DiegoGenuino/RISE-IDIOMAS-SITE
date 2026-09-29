/** Roletas em ordem crescente, parando da esquerda para a direita em 100%. */
export function initBentoSlot(): void {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = document.querySelectorAll<HTMLElement>('[data-bento-slot]');

  for (const target of targets) {
    if (target.dataset.slotBound === 'true') continue;
    target.dataset.slotBound = 'true';

    // O HTML/CSS já mostra 100%: sem animação ou JS, o conteúdo permanece correto.
    if (motion.matches || !('IntersectionObserver' in window)) continue;

    const strips = Array.from(target.querySelectorAll<HTMLElement>('[data-slot-steps]'));
    if (strips.length === 0 || strips.some((strip) => typeof strip.animate !== 'function')) {
      continue;
    }

    const animations: Animation[] = [];
    let played = false;

    const stop = (): void => {
      observer.disconnect();
      for (const animation of animations) animation.cancel();
      motion.removeEventListener('change', onMotionChange);
    };

    const onMotionChange = (): void => {
      if (motion.matches) stop();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (played || !entries.some((entry) => entry.isIntersecting)) return;
        played = true;
        observer.disconnect();

        if (motion.matches) {
          stop();
          return;
        }

        strips.forEach((strip, index) => {
          const steps = Number(strip.dataset.slotSteps);
          const animation = strip.animate(
            [{ transform: 'translateY(0)' }, { transform: `translateY(${-steps * 1.05}em)` }],
            {
              duration: 1150 + index * 160,
              delay: 100 + index * 80,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              fill: 'backwards',
            }
          );
          animations.push(animation);
        });

        void Promise.all(
          animations.map((animation) => animation.finished.catch(() => undefined))
        ).then(stop);
      },
      // Espera o número ficar visível, inclusive no mobile, onde o card é mais alto.
      { rootMargin: '0px 0px -8% 0px', threshold: 0.5 }
    );

    motion.addEventListener('change', onMotionChange);
    observer.observe(target);
  }
}
