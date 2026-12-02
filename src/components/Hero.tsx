import { useEffect, useRef, useState } from 'react';
import Button from './Button';
import { useAuth } from '../features/users/AuthContext';
import {
  formatMoney,
  getNextPastaPrice,
  getRecipeCostPerServing,
  getRecipeTotal,
  landingRecipeData,
} from './landingRecipeData';

interface HeroProps {
  pastaPrice: number;
  onPastaPriceToggle: () => void;
}

export default function Hero({ pastaPrice, onPastaPriceToggle }: HeroProps) {
  const { user } = useAuth();
  const recipeTotal = getRecipeTotal(pastaPrice);
  const targetCostPerServing = getRecipeCostPerServing(pastaPrice);
  const [costPerServing, setCostPerServing] = useState(targetCostPerServing);
  const [animatedTotal, setAnimatedTotal] = useState(recipeTotal);
  const costPerServingRef = useRef(targetCostPerServing);
  const totalRef = useRef(recipeTotal);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (prefersReducedMotion) {
      costPerServingRef.current = targetCostPerServing;
      setCostPerServing(targetCostPerServing);
      totalRef.current = recipeTotal;
      setAnimatedTotal(recipeTotal);
      return;
    }

    const fromCost = costPerServingRef.current;
    const fromTotal = totalRef.current;
    const startedAt = performance.now();
    const duration = 700;
    let animationFrame = 0;

    function animate(now: number) {
      const progress = Math.min((now - startedAt) / duration, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      const nextCost =
        fromCost + (targetCostPerServing - fromCost) * easedProgress;
      const nextTotal = fromTotal + (recipeTotal - fromTotal) * easedProgress;

      costPerServingRef.current = nextCost;
      setCostPerServing(nextCost);
      totalRef.current = nextTotal;
      setAnimatedTotal(nextTotal);

      if (progress < 1) {
        animationFrame = window.requestAnimationFrame(animate);
      }
    }

    animationFrame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [recipeTotal, targetCostPerServing]);

  const nextPastaPrice = getNextPastaPrice(pastaPrice);

  return (
    <section
      aria-labelledby="landing-hero-heading"
      className="hero-panel relative isolate"
    >
      <img
        src="/landing-food.avif"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/85 to-background/50"
      />

      <div className="relative z-10 mx-auto grid min-h-[39rem] max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:min-h-[43rem] lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.8fr)] lg:gap-12 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="mb-4 font-mono text-xs font-medium uppercase tracking-[0.18em] text-primary sm:text-sm">
            Recipe costs, item by item
          </p>
          <h1
            id="landing-hero-heading"
            className="mb-5 mt-0 max-w-[12ch] font-serif text-5xl font-medium leading-[0.98] tracking-[-0.02em] text-text sm:text-6xl lg:text-7xl"
          >
            Know the <span className="text-primary">real cost</span> of every
            recipe.
          </h1>
          <p className="max-w-lg text-sm leading-7 text-muted sm:text-base">
            Record package prices at your stores, then see how each ingredient
            changes the cost of a recipe and every serving.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button to={user ? '/dashboard' : '/register'} variant="primary">
              {user ? 'Open your workspace' : 'Get started'}
            </Button>
            <Button
              href="#how-it-works"
              variant="secondary"
              className="border-primary/20 bg-surface"
            >
              Follow the receipt
            </Button>
          </div>
        </div>

        <aside
          aria-label="Interactive Tuscan chickpea pasta cost example"
          className="receipt-paper relative mx-auto w-full max-w-md rotate-0 border-x border-t border-border bg-surface px-6 pb-8 pt-7 shadow-xl transition-transform duration-300 lg:translate-y-12 lg:rotate-[1.5deg] sm:px-8"
        >
          <div className="flex items-start justify-between gap-4 border-b border-dashed border-border pb-5">
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                Recipe cost · Example
              </p>
              <h2 className="mb-0 mt-0 font-serif text-2xl font-semibold leading-tight text-text sm:text-3xl">
                Tuscan chickpea pasta
              </h2>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
                {landingRecipeData.servings} servings · tap a price to see the change
              </p>
            </div>
            <span
              aria-hidden="true"
              className="shrink-0 pt-1 font-mono text-xs text-muted"
            >
              #001
            </span>
          </div>

          <p className="tap-hint mt-4 text-xs font-semibold text-primary">
            Try the pasta price <span aria-hidden="true">↘</span>
          </p>

          <div className="space-y-4 py-4">
            <div className="receipt-row flex items-baseline gap-2 text-sm">
              <span className="shrink-0 text-text">Pasta · 16 oz</span>
              <span aria-hidden="true" className="receipt-leader" />
              <button
                type="button"
                aria-label={`Pasta example price ${formatMoney(pastaPrice)}. Change to ${formatMoney(nextPastaPrice)}.`}
                aria-pressed={pastaPrice !== landingRecipeData.pastaPrice}
                onClick={onPastaPriceToggle}
                className="inline-flex shrink-0 items-center gap-2 rounded-sm font-mono font-medium tabular-nums text-primary underline decoration-dotted decoration-2 underline-offset-4 transition hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              >
                {formatMoney(pastaPrice)}
                <span
                  aria-hidden="true"
                  className="grid h-5 w-5 place-items-center rounded-full border border-primary/40 bg-primary/5 text-xs"
                >
                  ↻
                </span>
              </button>
            </div>
            <div className="receipt-row flex items-baseline gap-2 text-sm">
              <span className="shrink-0 text-text">Chickpeas · 15 oz</span>
              <span aria-hidden="true" className="receipt-leader" />
              <span className="shrink-0 font-mono tabular-nums text-text">
                {formatMoney(landingRecipeData.recipeLines.chickpeas)}
              </span>
            </div>
            <div className="receipt-row flex items-baseline gap-2 text-sm">
              <span className="shrink-0 text-text">Olive oil · 100 mL</span>
              <span aria-hidden="true" className="receipt-leader" />
              <span className="shrink-0 font-mono tabular-nums text-text">
                {formatMoney(landingRecipeData.recipeLines.oliveOil)}
              </span>
            </div>
            <div className="receipt-row flex items-baseline gap-2 text-sm">
              <span className="shrink-0 text-text">Tomatoes &amp; herbs</span>
              <span aria-hidden="true" className="receipt-leader" />
              <span className="shrink-0 font-mono tabular-nums text-text">
                {formatMoney(landingRecipeData.recipeLines.tomatoesAndHerbs)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-dashed border-border pt-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
                Cost per serving
              </p>
              <p
                aria-hidden="true"
                className="cost-number mt-1 text-4xl font-semibold leading-none text-primary"
              >
                {formatMoney(costPerServing)}
              </p>
            </div>
            <div
              key={recipeTotal.toFixed(2)}
              role="group"
              aria-label="Recipe total"
              className="receipt-total-stamp"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.12em]">
                Total
              </span>
              <span className="font-mono text-lg font-bold tabular-nums">
                {formatMoney(animatedTotal)}
              </span>
            </div>
            <p aria-live="polite" className="sr-only">
              Recipe total: {formatMoney(recipeTotal)}. Cost per serving:{' '}
              {formatMoney(targetCostPerServing)}.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
