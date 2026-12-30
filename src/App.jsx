import { MotionConfig } from 'motion/react';
import { ShopProvider } from './lib/shop.jsx';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import ShopGrid from './components/ShopGrid.jsx';
import Inside from './components/Inside.jsx';
import Studio from './components/Studio.jsx';
import PrintWall from './components/PrintWall.jsx';
import Footer from './components/Footer.jsx';
import Perks from './components/Perks.jsx';
import Collections, { NewIn } from './components/Collections.jsx';
import Overlays from './components/Overlays.jsx';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ShopProvider>
        <a className="skip" href="#shop">Skip to products</a>
        <Header />
        <main>
          <Hero />
          <Perks />
          <NewIn />
          <Collections />
          <ShopGrid />
          <Inside />
          <Studio />
          <PrintWall />
        </main>
        <Footer />
        <Overlays />
      </ShopProvider>
    </MotionConfig>
  );
}
