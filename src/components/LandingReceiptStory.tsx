import { useEffect, useRef, useState } from 'react';
import {
  formatMoney,
  getNextPastaPrice,
  getRecipeCostPerServing,
  getRecipeTotal,
  landingRecipeData,
} from './landingRecipeData';

const steps = [
  {
    eyebrow: 'Step 01 · Build the recipe',
    title: 'Start with the ingredients.',
    body: 'Add the amounts you use. Each ingredient becomes a line on the receipt.',
  },
  {
    eyebrow: 'Step 02 · Add store prices',
    title: 'Connect those amounts to what you buy.',
    body: 'Choose a store and use its saved product prices to work out each recipe line.',
  },
  {
    eyebrow: 'Step 03 · See the total',
    title: 'Finish with the cost per serving.',
    body: 'The receipt adds up the priced ingredients and divides the total by servings.',
  },
] as const;

interface LandingReceiptStoryProps {
  pastaPrice: number;
  onPastaPriceToggle: () => void;
}

export default function LandingReceiptStory({
  pastaPrice,
  onPastaPriceToggle,
}: LandingReceiptStoryProps) {
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);
  const recipeTotal = getRecipeTotal(pastaPrice);
  const costPerServing = getRecipeCostPerServing(pastaPrice);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSteps = entries.filter((entry) => entry.isIntersecting);
        if (visibleSteps.length === 0) return;

        const nearestStep = visibleSteps.reduce((nearest, entry) => {
          const nearestBounds = nearest.boundingClientRect;
          const entryBounds = entry.boundingClientRect;
          const viewportMiddle = window.innerHeight / 2;
          const nearestDistance = Math.abs(
            nearestBounds.top + nearestBounds.height / 2 - viewportMiddle,
          );
          const entryDistance = Math.abs(
            entryBounds.top + entryBounds.height / 2 - viewportMiddle,
          );
          return entryDistance < nearestDistance ? entry : nearest;
        });

        const index = Number(nearestStep.target.getAttribute('data-step'));
        if (!Number.isNaN(index)) setActiveStep(index);
      },
      { rootMargin: '-38% 0px -42% 0px', threshold: 0 },
    );

    stepRefs.current.forEach((step) => {
      if (step) observer.observe(step);
    });

    return () => observer.disconnect();
  }, []);

  const nextPastaPrice = getNextPastaPrice(pastaPrice);

  return (
    <section
      id="how-it-works"
      aria-labelledby="receipt-story-heading"
      className="scroll-mt-24 space-y-8"
    >
      <header className="max-w-2xl">
        <p className="mb-2 font-mono text-xs font-medium uppercase tracking-[0.16em] text-primary">
          How it works
        </p>
        <h2
          id="receipt-story-heading"
          className="mb-0 mt-0 font-serif text-3xl font-medium leading-tight tracking-[-0.02em] text-text sm:text-4xl"
        >
          Watch the recipe receipt come together.
        </h2>
        <p className="mt-3 leading-7 text-muted">
          Scroll through the three steps. The receipt stays in view as
          ingredients, store prices, and the final total appear.
        </p>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(20rem,1.1fr)] lg:gap-14">
        <aside className="order-1 sticky top-20 self-start lg:order-2 lg:top-24">
          <div className="receipt-paper relative mx-auto max-w-lg border-x border-t border-border bg-surface px-5 pb-8 pt-5 shadow-lg sm:px-7 sm:pt-7">
            <div className="flex items-start justify-between gap-4 border-b border-dashed border-border pb-4">
              <div>
                <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Example · Kroger
                </p>
                <h3 className="mb-0 mt-0 font-serif text-xl font-semibold text-text sm:text-2xl">
                  Garden tomato pasta
                </h3>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                  {landingRecipeData.servings} servings
                </p>
              </div>
              <span className="pt-1 font-mono text-[10px] text-muted">
                {String(activeStep + 1).padStart(2, '0')} / 03
              </span>
            </div>

            {activeStep >= 1 && (
              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-primary">
                Prices from one saved store
              </p>
            )}

            <div className="space-y-2.5 py-4">
              <ReceiptLine
                label="Pasta · 16 oz"
                price={activeStep >= 1 ? pastaPrice : null}
                onPriceClick={
                  activeStep >= 1 ? onPastaPriceToggle : undefined
                }
                nextPrice={nextPastaPrice}
              />
              <ReceiptLine
                label="Chickpeas · 15 oz"
                price={
                  activeStep >= 1
                    ? landingRecipeData.recipeLines.chickpeas
                    : null
                }
              />
              <ReceiptLine
                label="Olive oil · 100 mL"
                price={
                  activeStep >= 1
                    ? landingRecipeData.recipeLines.oliveOil
                    : null
                }
              />
              <ReceiptLine
                label="Tomatoes & herbs"
                price={
                  activeStep >= 1
                    ? landingRecipeData.recipeLines.tomatoesAndHerbs
                    : null
                }
              />
            </div>

            {activeStep >= 2 ? (
              <div className="flex items-center justify-between gap-3 border-t border-dashed border-border pt-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                    Cost per serving
                  </p>
                  <p className="cost-number mt-1 text-3xl font-semibold leading-none text-primary">
                    {formatMoney(costPerServing)}
                  </p>
                </div>
                <div
                  key={recipeTotal.toFixed(2)}
                  role="group"
                  aria-label={`Recipe total ${formatMoney(recipeTotal)}`}
                  aria-live="polite"
                  className="receipt-total-stamp"
                >
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em]">
                    Total
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums">
                    {formatMoney(recipeTotal)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="border-t border-dashed border-border pt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                {activeStep === 0
                  ? 'Store prices appear next'
                  : 'Recipe total appears next'}
              </p>
            )}
          </div>
          {activeStep >= 1 && (
            <p className="tap-hint mt-4 text-center text-xs font-medium text-primary">
              Tap a price to see how the total changes{' '}
              <span aria-hidden="true">↗</span>
            </p>
          )}
        </aside>

        <div className="order-2 space-y-8 lg:order-1 lg:space-y-0">
          {steps.map((step, index) => (
            <article
              key={step.eyebrow}
              ref={(node) => {
                stepRefs.current[index] = node;
              }}
              data-step={index}
              aria-labelledby={`receipt-step-${index + 1}`}
              className={`flex min-h-[52vh] flex-col justify-center border-t border-border py-8 transition-opacity duration-300 lg:min-h-[70vh] ${
                activeStep === index ? 'opacity-100' : 'opacity-50'
              }`}
            >
              <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-primary">
                {step.eyebrow}
              </p>
              <h3
                id={`receipt-step-${index + 1}`}
                className="mb-0 mt-3 max-w-md font-serif text-3xl font-medium leading-tight tracking-[-0.02em] text-text sm:text-4xl"
              >
                {step.title}
              </h3>
              <p className="mt-4 max-w-md leading-7 text-muted">{step.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ReceiptLine({
  label,
  price,
  onPriceClick,
  nextPrice,
}: {
  label: string;
  price: number | null;
  onPriceClick?: () => void;
  nextPrice?: number;
}) {
  return (
    <div className="receipt-row flex items-baseline gap-2 text-xs sm:text-sm">
      <span className="shrink-0 text-text">{label}</span>
      <span aria-hidden="true" className="receipt-leader" />
      {onPriceClick && price !== null ? (
        <button
          type="button"
          aria-label={`Pasta example price ${formatMoney(price)}. Change to ${formatMoney(nextPrice ?? price)}.`}
          aria-pressed={price !== landingRecipeData.pastaPrice}
          onClick={onPriceClick}
          className="shrink-0 rounded-sm font-mono font-medium tabular-nums text-primary underline decoration-dotted decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          {formatMoney(price)}
        </button>
      ) : (
        <span className="shrink-0 font-mono tabular-nums text-text">
          {price === null ? '···' : formatMoney(price)}
        </span>
      )}
    </div>
  );
}
