import { useLayoutEffect, useRef, useState } from 'react';

export type OnboardingStep = 'create' | 'select' | 'configure' | 'add' | 'details' | 'colors' | 'save' | 'close' | 'finish';

const steps: Record<OnboardingStep, { position: number; title: string; text: string }> = {
  create: {
    position: 1,
    title: 'Crie sua primeira lista',
    text: 'Digite um nome e clique em Criar.',
  },
  select: {
    position: 2,
    title: 'Ative a lista',
    text: 'Selecione a lista criada e confirme para usá-la nos estudos.',
  },
  configure: {
    position: 3,
    title: 'Abra as configurações',
    text: 'Clique na engrenagem para adicionar disciplinas.',
  },
  add: {
    position: 4,
    title: 'Abra o cadastro',
    text: 'Clique no livro para abrir os campos da disciplina.',
  },
  details: {
    position: 5,
    title: 'Cadastre a disciplina',
    text: 'Informe o nome e escolha se a disciplina é de Humanas ou Exatas.',
  },
  colors: {
    position: 6,
    title: 'Personalize as cores',
    text: 'Se quiser, escolha as cores da lista e da primeira disciplina nos seletores destacados.',
  },
  save: {
    position: 7,
    title: 'Salve a configuração',
    text: 'Clique em Salvar alterações para guardar a disciplina na lista.',
  },
  close: {
    position: 8,
    title: 'Volte para a lista',
    text: 'Clique no X para fechar as configurações.',
  },
  finish: {
    position: 9,
    title: 'Tudo pronto',
    text: 'Clique em Concluir configuração para abrir o Início com a sugestão de estudo e as instruções da primeira sessão.',
  },
};

export default function OnboardingGuide({ step, onSkip }: { step: OnboardingStep; onSkip?: () => void }) {
  const [rects, setRects] = useState<DOMRect[]>([]);
  const cardRef = useRef<HTMLElement>(null);
  const [cardHeight, setCardHeight] = useState(140);
  const content = steps[step];

  useLayoutEffect(() => {
    const selector = step === 'close' ? '.list-editor-modal .modal-close' : `[data-tour="${step}"]`;
    const targets = Array.from(document.querySelectorAll<HTMLElement>(selector));
    if (targets.length === 0) {
      setRects([]);
      return;
    }

    const descriptions = targets.map((target) => target.getAttribute('aria-describedby'));
    targets.forEach((target) => target.setAttribute('aria-describedby', 'onboarding-guide-message'));
    const update = () => setRects(targets.map((target) => target.getBoundingClientRect()));
    const observer = new ResizeObserver(update);
    targets.forEach((target) => observer.observe(target));
    targets[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      targets.forEach((target, index) => {
        const previousDescription = descriptions[index];
        if (previousDescription === null) target.removeAttribute('aria-describedby');
        else target.setAttribute('aria-describedby', previousDescription);
      });
    };
  }, [step]);

  useLayoutEffect(() => {
    if (cardRef.current) setCardHeight(cardRef.current.getBoundingClientRect().height);
  }, [step, rects]);

  if (rects.length === 0) return null;

  const rect = rects[0];

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const cardWidth = Math.min(320, viewportWidth - 32);
  const left = Math.max(16, Math.min(rect.left + rect.width / 2 - cardWidth / 2, viewportWidth - cardWidth - 16));
  const below = rect.bottom + cardHeight + 30 <= viewportHeight;
  const top = below
    ? rect.bottom + 18
    : Math.max(16, rect.top - cardHeight - 18);
  const arrowLeft = Math.max(20, Math.min(rect.left + rect.width / 2 - left, cardWidth - 20));
  const padding = 8;

  return (
    <div className="onboarding-guide" data-testid="onboarding-guide">
      {rects.map((targetRect, index) => (
        <div
          className="onboarding-spotlight"
          data-testid="onboarding-spotlight"
          aria-hidden="true"
          key={index}
          style={{
            top: targetRect.top - padding,
            left: targetRect.left - padding,
            width: targetRect.width + padding * 2,
            height: targetRect.height + padding * 2,
          }}
        />
      ))}
      <aside
        className={`onboarding-message ${below ? 'below' : 'above'} ${step === 'colors' ? 'interactive' : ''}`}
        ref={cardRef}
        role="status"
        aria-label="Tutorial de primeiro acesso"
        style={{ top, left, width: cardWidth }}
      >
        <span className="onboarding-arrow" aria-hidden="true" style={{ left: arrowLeft }} />
        <p className="onboarding-progress">Passo {content.position} de {Object.keys(steps).length}</p>
        <h2>{content.title}</h2>
        <p id="onboarding-guide-message">{content.text}</p>
        {step === 'colors' && (
          <div className="onboarding-actions">
            <button type="button" onClick={onSkip}>Pular</button>
            <button className="primary" type="button" onClick={onSkip}>Continuar</button>
          </div>
        )}
      </aside>
    </div>
  );
}
