import { useEffect, useRef, useState } from 'react';
import { formatMoney } from './landingRecipeData';

const cookieRecipe = {
  title: '3-Ingredient Peanut Butter Oatmeal Cookies',
  instructions:
    'Stir 1/2 cup peanut butter, 1/4 cup maple syrup, and 1/2 cup quick-cooking oats together. Scoop onto a lined baking sheet, flatten slightly, and bake at 350°F for 9–10 minutes.',
  ingredients: {
    peanutButter: {
      label: 'Peanut butter · 1/2 cup',
      packageLabel: 'Peanut butter · 16 oz',
      recipeAmount: '1/2 cup',
      price: 0.65,
      alternatePrice: 0.85,
      packagePrice: 2.6,
    },
    mapleSyrup: {
      label: 'Maple syrup · 1/4 cup',
      packageLabel: 'Maple syrup · 12 fl oz',
      recipeAmount: '1/4 cup',
      price: 0.75,
      alternatePrice: 0.95,
      packagePrice: 4.5,
    },
    oats: {
      label: 'Quick-cooking oats · 1/2 cup',
      packageLabel: 'Quick-cooking oats · 18 oz',
      recipeAmount: '1/2 cup',
      price: 0.18,
      packagePrice: 2.16,
    },
  },
} as const;

const steps = [
  {
    eyebrow: 'Step 01 · Build the recipe',
    title: 'Start with the ingredients.',
    body: 'Add the amounts you use. Each ingredient becomes a line on the receipt.',
  },
  {
    eyebrow: 'Step 02 · Add store prices',
    title: 'Connect those amounts to what you buy.',
    body: 'Choose a store to see the package sizes and prices used to calculate each recipe line.',
  },
  {
    eyebrow: 'Step 03 · See the total',
    title: 'See the recipe total.',
    body: 'The receipt shows the cost of the amounts used and adds them up for the batch.',
  },
] as const;

export default function LandingReceiptStory() {
  const [activeStep, setActiveStep] = useState(0);
  const [peanutButterPrice, setPeanutButterPrice] = useState<number>(
    cookieRecipe.ingredients.peanutButter.price,
  );
  const [mapleSyrupPrice, setMapleSyrupPrice] = useState<number>(
    cookieRecipe.ingredients.mapleSyrup.price,
  );
  const stepRefs = useRef<Array<HTMLElement | null>>([]);
  const recipeTotal =
    peanutButterPrice +
    mapleSyrupPrice +
    cookieRecipe.ingredients.oats.price;
  const nextPeanutButterPrice =
    peanutButterPrice === cookieRecipe.ingredients.peanutButter.price
      ? cookieRecipe.ingredients.peanutButter.alternatePrice
      : cookieRecipe.ingredients.peanutButter.price;
  const nextMapleSyrupPrice =
    mapleSyrupPrice === cookieRecipe.ingredients.mapleSyrup.price
      ? cookieRecipe.ingredients.mapleSyrup.alternatePrice
      : cookieRecipe.ingredients.mapleSyrup.price;

  function togglePeanutButterPrice() {
    setPeanutButterPrice((currentPrice) =>
      currentPrice === cookieRecipe.ingredients.peanutButter.price
        ? cookieRecipe.ingredients.peanutButter.alternatePrice
        : cookieRecipe.ingredients.peanutButter.price,
    );
  }

  function toggleMapleSyrupPrice() {
    setMapleSyrupPrice((currentPrice) =>
      currentPrice === cookieRecipe.ingredients.mapleSyrup.price
        ? cookieRecipe.ingredients.mapleSyrup.alternatePrice
        : cookieRecipe.ingredients.mapleSyrup.price,
    );
  }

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
                <h3 className="mb-0 mt-0 font-serif text-xl font-semibold text-text sm:text-2xl">
                  {cookieRecipe.title}
                </h3>
                <p className="mt-3 text-xs leading-5 text-muted">
                  {cookieRecipe.instructions}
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
                label={
                  activeStep >= 1
                    ? cookieRecipe.ingredients.peanutButter.packageLabel
                    : cookieRecipe.ingredients.peanutButter.label
                }
                detail={
                  activeStep >= 2
                    ? `Recipe uses ${cookieRecipe.ingredients.peanutButter.recipeAmount}`
                    : undefined
                }
                price={
                  activeStep === 0
                    ? null
                    : activeStep === 1
                      ? cookieRecipe.ingredients.peanutButter.packagePrice
                      : peanutButterPrice
                }
                onPriceClick={
                  activeStep >= 2 ? togglePeanutButterPrice : undefined
                }
                nextPrice={nextPeanutButterPrice}
                initialPrice={cookieRecipe.ingredients.peanutButter.price}
              />
              <ReceiptLine
                label={
                  activeStep >= 1
                    ? cookieRecipe.ingredients.mapleSyrup.packageLabel
                    : cookieRecipe.ingredients.mapleSyrup.label
                }
                detail={
                  activeStep >= 2
                    ? `Recipe uses ${cookieRecipe.ingredients.mapleSyrup.recipeAmount}`
                    : undefined
                }
                price={
                  activeStep === 0
                    ? null
                    : activeStep === 1
                      ? cookieRecipe.ingredients.mapleSyrup.packagePrice
                      : mapleSyrupPrice
                }
                onPriceClick={
                  activeStep >= 2 ? toggleMapleSyrupPrice : undefined
                }
                nextPrice={nextMapleSyrupPrice}
                initialPrice={cookieRecipe.ingredients.mapleSyrup.price}
              />
              <ReceiptLine
                label={
                  activeStep >= 1
                    ? cookieRecipe.ingredients.oats.packageLabel
                    : cookieRecipe.ingredients.oats.label
                }
                detail={
                  activeStep >= 2
                    ? `Recipe uses ${cookieRecipe.ingredients.oats.recipeAmount}`
                    : undefined
                }
                price={
                  activeStep === 0
                    ? null
                    : activeStep === 1
                      ? cookieRecipe.ingredients.oats.packagePrice
                      : cookieRecipe.ingredients.oats.price
                }
              />
            </div>

            {activeStep >= 2 ? (
              <div className="flex items-center justify-end gap-3 border-t border-dashed border-border pt-4">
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
            {activeStep >= 2 && (
              <p className="mt-4 text-center text-xs font-semibold text-red-700">
                Tap a price to see how it changes
              </p>
            )}
          </div>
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
  detail,
  price,
  onPriceClick,
  nextPrice,
  initialPrice,
}: {
  label: string;
  detail?: string;
  price: number | null;
  onPriceClick?: () => void;
  nextPrice?: number;
  initialPrice?: number;
}) {
  return (
    <div className="receipt-row flex items-baseline gap-2 text-xs sm:text-sm">
      <span className="flex shrink-0 flex-col text-text">
        <span>{label}</span>
        {detail && (
          <span className="text-[10px] leading-4 text-muted">{detail}</span>
        )}
      </span>
      <span aria-hidden="true" className="receipt-leader" />
      {onPriceClick && price !== null ? (
        <button
          type="button"
          aria-label={`${label} price ${formatMoney(price)}. Change to ${formatMoney(nextPrice ?? price)}.`}
          aria-pressed={initialPrice !== undefined && price !== initialPrice}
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
