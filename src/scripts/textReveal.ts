import type { gsap as GsapType } from 'gsap';

type Gsap = typeof GsapType;
type Timeline = ReturnType<Gsap['timeline']>;
type SplitInstance = {
  words: HTMLElement[];
};

/**
 * Revela títulos por palavra. Na Hero, anima o bloco inteiro para preservar o
 * HTML original durante as alternâncias de público.
 *
 * Cada elemento é dividido apenas uma vez. Isso evita wrappers aninhados ao
 * alternar o público da Hero e permite interromper/reiniciar a animação sem
 * deixar estilos inline incompletos.
 */
export async function initTextReveal(): Promise<void> {
  const root = document.documentElement;
  let failSafe = 0;

  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('ds-split-off');
      return;
    }

    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-split]'));
    if (targets.length === 0) return;

    // Uma falha de rede nunca pode manter conteúdo essencial oculto.
    failSafe = window.setTimeout(() => root.classList.add('ds-split-off'), 3500);

    const [{ gsap }, { SplitText }] = await Promise.all([import('gsap'), import('gsap/SplitText')]);

    gsap.registerPlugin(SplitText);
    await document.fonts?.ready;

    const instances = new WeakMap<HTMLElement, SplitInstance>();
    const heroTargets = targets.filter((target) => target.dataset.split === 'hero');
    let heroTimeline: Timeline | null = null;
    let heroFrame = 0;

    const prepare = (target: HTMLElement): SplitInstance => {
      const current = instances.get(target);
      if (current) return current;

      const instance = SplitText.create(target, {
        type: 'words',
        wordsClass: 'ds-word',
        aria: 'auto',
      }) as SplitInstance;

      instances.set(target, instance);
      target.dataset.splitDone = 'true';
      return instance;
    };

    const play = (target: HTMLElement, isHero: boolean): Timeline | null => {
      if (target.offsetParent === null && target.getClientRects().length === 0) return null;

      if (isHero) {
        target.dataset.splitDone = 'true';
        gsap.killTweensOf(target);
        gsap.set(target, { clearProps: 'opacity,visibility,transform' });

        return gsap.timeline().fromTo(
          target,
          { autoAlpha: 0, y: 18 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.58,
            ease: 'power3.out',
            clearProps: 'opacity,visibility,transform',
          }
        );
      }

      const { words } = prepare(target);
      gsap.killTweensOf(words);
      gsap.set(words, { clearProps: 'opacity,visibility,transform' });

      return gsap.timeline().fromTo(
        words,
        { autoAlpha: 0, yPercent: 22 },
        {
          autoAlpha: 1,
          yPercent: 0,
          duration: 0.5,
          stagger: 0.028,
          ease: 'power3.out',
          clearProps: 'opacity,visibility,transform',
        }
      );
    };

    const playHero = (target: HTMLElement): void => {
      heroTimeline?.kill();
      gsap.killTweensOf(heroTargets);
      gsap.set(heroTargets, { clearProps: 'opacity,visibility,transform' });

      heroTimeline = play(target, true);
    };

    const activeHero = heroTargets.find(
      (target) => target.offsetParent !== null || target.getClientRects().length > 0
    );
    if (activeHero) playHero(activeHero);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          play(entry.target as HTMLElement, false);
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.01 }
    );

    for (const target of targets) {
      if (target.dataset.split !== 'hero') observer.observe(target);
    }

    window.addEventListener('rise:audiencechange', (event) => {
      const audience = (event as CustomEvent<{ audience?: string }>).detail?.audience;
      const target = heroTargets.find((candidate) => candidate.dataset.aud === audience);
      if (!target) return;

      window.cancelAnimationFrame(heroFrame);
      heroFrame = window.requestAnimationFrame(() => playHero(target));
    });

    window.clearTimeout(failSafe);
  } catch {
    // A animação é progressiva: qualquer falha deve deixar todo o texto visível.
    window.clearTimeout(failSafe);
    root.classList.add('ds-split-off');
  }
}
