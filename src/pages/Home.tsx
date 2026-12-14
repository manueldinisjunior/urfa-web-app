import ServiceCards from '../components/ServiceCards';
import '../styles/service-showcase.css';
import HeroVideo from '../components/HeroVideo';
import BrandVideos from '../components/BrandVideos';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import ProductList from '../components/product/ProductList';
import ProductModal from '../components/product/ProductModal';
import { useCatalog } from '../hooks/useCatalog';
import { Notice } from '../components/OperationsUI';
import { useResource } from '../hooks/useResource';
import type { Settings } from '../features/operations';
import { DEMO_MODE } from '../utils/api';
import { addItem } from '../features/cart/cartSlice';
import type { AppDispatch } from '../store';
import type { Product } from '../types';
import { assetUrl } from '../utils/assetUrl';
import { createCartItem } from '../utils/cartItem';

const favoritesHeadings = { de: 'Beliebt im Restaurant.', en: 'Popular at the restaurant.', tr: 'Restoranda sevilenler.', pt: 'Populares no restaurante.' };
function currentHeadingLanguage(): keyof typeof favoritesHeadings {
  try {
    const code = localStorage.getItem('urfa-language');
    return code && Object.prototype.hasOwnProperty.call(favoritesHeadings, code) ? code as keyof typeof favoritesHeadings : 'de';
  } catch { return 'de'; }
}

const homepageSections = [
  { id: 'hero', label: 'Startbereich' },
  { id: 'favorites', label: 'Favoriten' },
  { id: 'moments', label: 'Urfa auf TikTok' },
  { id: 'service', label: 'Service' },
  { id: 'gallery', label: 'Türkische Küche' },
  { id: 'location', label: 'Standort' },
  { id: 'footer', label: 'Footer' },
] as const;

const Home = () => {
  const { products, loading, error } = useCatalog();
  const { data: operating } = useResource<Settings>(DEMO_MODE?null:'/settings',30000);
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const [headingLanguage, setHeadingLanguage] = useState(currentHeadingLanguage);
  useEffect(() => {
    const update = (event: Event) => {
      const code = (event as CustomEvent<string>).detail;
      if (Object.prototype.hasOwnProperty.call(favoritesHeadings, code)) setHeadingLanguage(code as keyof typeof favoritesHeadings);
    };
    window.addEventListener('urfa-language-change', update);
    return () => window.removeEventListener('urfa-language-change', update);
  }, []);
  const [activeSection, setActiveSection] = useState('hero');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const addToCart = (product: Product) => {
    if (product.variants?.length || product.configurationPending || product.optionGroups?.length || product.extras?.length) setSelectedProduct(product);
    else dispatch(addItem(createCartItem(product)));
  };

  const scrollToSection = useCallback((sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    setActiveSection(sectionId);
  }, []);

  useEffect(() => {
    const requestedSection = new URLSearchParams(location.search).get('section');

    if (requestedSection && homepageSections.some(({ id }) => id === requestedSection)) {
      requestAnimationFrame(() => scrollToSection(requestedSection));
    }
  }, [location.search, scrollToSection]);

  useEffect(() => {
    let animationFrame = 0;

    const updateActiveSection = () => {
      const pageMarker = window.scrollY + window.innerHeight * 0.45;
      const currentSection = homepageSections.reduce((current, section) => {
        const element = document.getElementById(section.id);
        return element && element.offsetTop <= pageMarker ? section.id : current;
      }, homepageSections[0].id as string);

      setActiveSection(currentSection);
      animationFrame = 0;
    };

    const handleScroll = () => {
      if (!animationFrame) animationFrame = requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (animationFrame) cancelAnimationFrame(animationFrame);
    };
  }, []);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.home-reveal'));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: [0, 0.01] });
    sections.filter(section => section.id !== 'service').forEach(section => observer.observe(section));
    const service = document.getElementById('service');
    const serviceObserver = new IntersectionObserver(([entry]) => {
      entry.target.classList.toggle('is-visible', entry.isIntersecting);
    }, { rootMargin: '0px 0px -30% 0px', threshold: 0.05 });
    if (service) serviceObserver.observe(service);
    const iconObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle('is-in-view', entry.isIntersecting));
    }, { rootMargin: '-25% 0px -25% 0px', threshold: 0.1 });
    service?.querySelectorAll('.service-copy').forEach(group => iconObserver.observe(group));


    return () => {
      observer.disconnect();
      serviceObserver.disconnect();
      iconObserver.disconnect();
    };
  }, []);

  const dotsOnDarkBackground = activeSection === 'hero' || activeSection === 'service' || activeSection === 'footer';

  return (
    <>
      <section id="hero" className="editorial-hero home-reveal" style={{ backgroundImage: `url(${assetUrl('assets/urfa-hero.webp')})` }}>
        <HeroVideo />
        <div className="hero-overlay" />
        <div className="hero-content">
          <p className="section-kicker light">Urfa Grill · Hildesheim</p>
          {operating && <span className={`status-badge status-${operating.isOpen?'confirmed':'delivered'}`}>{operating.isOpen?'Annahme geöffnet':'Annahme pausiert'}</span>}
          <h1>Spezialitäten<br /><span className="brand-heading-accent">vom Holzkohlegrill</span></h1>
          <p>Tavuk Şiş, gemischte Grillteller und vegetarische Gerichte in der Hildesheimer Innenstadt.</p>
          <div className="hero-actions">
            <Link className="red-button" to="/menu">Zur Speisekarte</Link>
            <Link className="outline-button light" to="/about">Unsere Geschichte</Link>
          </div>
        </div>
        <nav className={`section-dots ${dotsOnDarkBackground ? 'on-dark' : 'on-light'}`} aria-label="Startseitenabschnitte">
          {homepageSections.map(({ id, label }) => (
            <Link
              key={id}
              to={`/?section=${id}`}
              className={activeSection === id ? 'active' : ''}
              aria-label={`Zu ${label} scrollen`}
              aria-current={activeSection === id ? 'location' : undefined}
              onClick={() => scrollToSection(id)}
            />
          ))}
        </nav>
      </section>

      <section id="favorites" className="editorial-section favorites-section home-reveal">
        <div className="section-title-row">
          <div>
            <p className="section-kicker">Speisekarte</p>
            <h2 className="notranslate" translate="no" lang={headingLanguage}>{favoritesHeadings[headingLanguage]}</h2>
          </div>
          <Link className="arrow-link" to="/menu">Alle Gerichte ansehen <span>→</span></Link>
        </div>
        {loading && <Notice>Speisekarte wird geladen …</Notice>}{error && <Notice error>{error}</Notice>}
        <ProductList products={products.filter((product) => product.featured)} onAddToCart={addToCart} onViewProduct={setSelectedProduct} />
      </section>

      <BrandVideos />
      <section id="service" className="service-showcase home-reveal" aria-labelledby="service-title">
        <header className="service-heading">
          <p className="service-eyebrow">URFA GRILL</p>
          <h2 id="service-title">Hier essen <em>oder mitnehmen?</em></h2>
          <p><Link to="/menu" style={{ textDecoration: 'underline' }}>Gerichte zur Abholung auswählen</Link></p>
        </header>
        <div className="service-copy left">
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path pathLength="100" d="M32 59S9 39 9 24a23 23 0 0 1 46 0c0 15-23 35-23 35Z" /><path pathLength="100" d="M41 24a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
          <h3>MITTEN IN HILDESHEIM</h3>
          <p>Du findest uns in der Schuhstraße 39.</p>
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path pathLength="100" d="M4 17 32 3l28 14v30L32 61 4 47Z" /><path pathLength="100" d="M4 17l28 15 28-15M32 32v29M18 10l28 15v15" /></svg>
          <h3>ABHOLUNG</h3>
          <p>Hol deine Bestellung direkt im Restaurant ab.</p>
        </div>
        <ServiceCards />
        <div className="service-copy right">
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path pathLength="100" d="M60 32a28 28 0 1 1-56 0 28 28 0 0 1 56 0Z" /><path pathLength="100" d="M32 13v19h17" /></svg>
          <h3>RESERVIERUNG</h3>
          <p><Link to="/reservar" style={{ textDecoration: 'underline' }}>Datum und Uhrzeit wählen</Link></p>
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path pathLength="100" d="M5 10h54a2 2 0 0 1 2 2v40a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Z" /><path pathLength="100" d="M3 22h58M32 43h6M47 43h8" /></svg>
          <h3>PREISE</h3>
          <p>Im Warenkorb siehst du den Gesamtpreis inklusive Extras.</p>
        </div>
      </section>

      <section id="gallery" className="food-gallery editorial-section" aria-labelledby="food-gallery-title">
        <div className="section-title-row"><div><p className="section-kicker">Türkische Küche</p><h2 id="food-gallery-title">Ein Blick auf die Teller</h2></div><Link className="red-button" to="/menu">Speisekarte entdecken</Link></div>
        <div className="food-gallery-grid">
          <img src={assetUrl('assets/urfa-table.webp')} alt="Türkische Spezialitäten mit Fleisch, Salat und Dips" width="1400" height="613" loading="lazy" decoding="async" />
          <img src={assetUrl('assets/urfa-skewers.webp')} alt="Gegrillte Fleischspieße mit Gemüse und Saucen" width="679" height="889" loading="lazy" decoding="async" />
          <img src={assetUrl('assets/urfa-grill.webp')} alt="Grillfleisch mit Paprika und frischen Zwiebeln" width="1400" height="934" loading="lazy" decoding="async" />
          <img src={assetUrl('assets/urfa-kebab.webp')} alt="Kebab mit Reis, Tomaten und würziger Sauce" width="1400" height="933" loading="lazy" decoding="async" />
        </div>
      </section>

      <section id="location" className="location-section home-reveal">
        <div className="location-photo">
          <img src={assetUrl('assets/urfa-contact.webp')} alt="Warmer Innenraum eines modernen türkischen Grillrestaurants" loading="lazy" decoding="async" />
        </div>
        <div className="location-copy">
          <p className="section-kicker">Besuche uns</p>
          <h2>Hildesheim</h2>
          <p><a href="https://www.google.com/maps/search/?api=1&amp;query=Schuhstra%C3%9Fe+39+31134+Hildesheim" style={{ textDecoration: 'underline' }}>Route in Google Maps öffnen</a></p>
          <dl>
            <div><dt>Adresse</dt><dd>Schuhstraße 39, 31134 Hildesheim</dd></div>
            <div><dt>Kontakt</dt><dd><a href="tel:04951219890410">04951 219890410</a></dd></div>
          </dl>
          <Link className="red-button" to="/reservar">Tisch reservieren</Link>
        </div>
      </section>
      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </>
  );
};

export default Home;
