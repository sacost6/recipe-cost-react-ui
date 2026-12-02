import { useState } from 'react';
import Hero from '../components/Hero';
import LandingBenefitsReceipt from '../components/LandingBenefitsReceipt';
import LandingReceiptStory from '../components/LandingReceiptStory';
import {
  getNextPastaPrice,
  landingRecipeData,
} from '../components/landingRecipeData';

export default function Home() {
  const [pastaPrice, setPastaPrice] = useState<number>(
    landingRecipeData.pastaPrice,
  );

  function togglePastaPrice() {
    setPastaPrice((currentPrice) => getNextPastaPrice(currentPrice));
  }

  return (
    <main className="flex-1">
      <Hero pastaPrice={pastaPrice} onPastaPriceToggle={togglePastaPrice} />
      <div className="relative z-10 mx-auto w-full max-w-7xl space-y-20 px-4 pb-16 pt-10 sm:px-6 lg:-mt-12 lg:px-8 lg:pt-24">
        <LandingReceiptStory
          pastaPrice={pastaPrice}
          onPastaPriceToggle={togglePastaPrice}
        />
        <LandingBenefitsReceipt pastaPrice={pastaPrice} />
      </div>
    </main>
  );
}
