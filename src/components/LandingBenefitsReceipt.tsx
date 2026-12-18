import {
  getOliveOilShareCents,
  getPackageBasketTotal,
  getRecipeCostPerServing,
  landingRecipeData,
} from './landingRecipeData';
import { formatMoney } from '../lib/format';

interface LandingBenefitsReceiptProps {
  pastaPrice: number;
}

export default function LandingBenefitsReceipt({
  pastaPrice,
}: LandingBenefitsReceiptProps) {
  const basketTotal = getPackageBasketTotal(pastaPrice);
  const costPerServing = getRecipeCostPerServing(pastaPrice);

  const products = [
    { name: 'Olive oil · 500 mL', price: landingRecipeData.packagePrices.oliveOil },
    { name: 'Flour · 2 lb', price: landingRecipeData.packagePrices.flour },
    { name: 'Pasta · 16 oz', price: pastaPrice },
    { name: 'Chickpeas · 15 oz', price: landingRecipeData.packagePrices.chickpeas },
  ];

  return (
    <section
      aria-labelledby="landing-benefits-heading"
      className="mx-auto max-w-7xl"
    >
      <div className="receipt-paper relative border-x border-t border-border bg-surface px-6 pb-8 pt-7 shadow-md sm:px-10 sm:pt-10">
        <header className="border-b border-dashed border-border pb-6 text-center">
          <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
            Example · package prices
          </p>
          <h2
            id="landing-benefits-heading"
            className="mb-0 mt-0 font-serif text-3xl font-medium leading-tight tracking-[-0.02em] text-text sm:text-4xl"
          >
            Olive oil is {getOliveOilShareCents()}¢ of your{' '}
            {formatMoney(costPerServing)} serving.
          </h2>
          <p className="mx-auto mt-3 max-w-[52ch] text-center text-sm leading-6 text-muted sm:text-base">
            These package prices are saved by store. The recipe receipt uses
            the amount of each product you actually use.
          </p>
        </header>

        <div className="space-y-4 py-6 sm:px-4">
          {products.map((product) => (
            <div
              key={product.name}
              className="receipt-row flex items-baseline gap-2 text-sm sm:text-base"
            >
              <span className="shrink-0 text-text">{product.name}</span>
              <span aria-hidden="true" className="receipt-leader" />
              <span className="shrink-0 font-mono tabular-nums text-text">
                {formatMoney(product.price)}
              </span>
            </div>
          ))}
        </div>

        <footer className="flex items-center justify-between gap-4 border-t-2 border-double border-border pt-5">
          <span className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-text sm:text-sm">
            Basket total
          </span>
          <div
            key={basketTotal.toFixed(2)}
            role="group"
            aria-label={`Basket total ${formatMoney(basketTotal)}`}
            className="receipt-total-stamp"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.12em]">
              Total
            </span>
            <span className="font-mono text-lg font-bold tabular-nums">
              {formatMoney(basketTotal)}
            </span>
          </div>
        </footer>
      </div>
    </section>
  );
}
