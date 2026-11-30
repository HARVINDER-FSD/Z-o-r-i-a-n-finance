import React, { useEffect, useRef, useState } from 'react';
import Navigation from './components/Navigation';
import Footer from './components/Footer';
import Home from './pages/HomeMain';
import AutoLoans from './pages/AutoLoans';
import PersonalLoans from './pages/PersonalLoans';
import HomeImprovement from './pages/HomeImprovement';
import DebtConsolidation from './pages/DebtConsolidation';
import EmergencyLoans from './pages/EmergencyLoans';
import Apply from './pages/Apply';
import About from './pages/About';
import FAQ from './pages/FAQ';
import Contact from './pages/Contact';
import ThankYou from './pages/ThankYou';
import './App.css';

const VALID_PAGES = new Set([
  'home',
  'auto-loans',
  'personal-loans',
  'home-improvement',
  'debt-consolidation',
  'emergency-loans',
  'apply',
  'about',
  'faq',
  'contact',
  'thank-you'
]);

const getPageFromPath = (pathname) => {
  const clean = (pathname || '/').replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!clean) return 'home';
  if (clean === 'thankyou') return 'thank-you';
  return VALID_PAGES.has(clean) ? clean : 'home';
};

function App() {
  const [currentPage, setCurrentPageState] = useState(() =>
    getPageFromPath(window.location.pathname)
  );
  // Home page ke card (hero calculator / pre-qualification) se liya gaya loan draft,
  // jo Apply form me prefill hota hai.
  const loanDraftRef = useRef(null);
  // Form submit hone ke baad Thank You page pe details dikhane ke liye
  const [submissionData, setSubmissionData] = useState(null);

  const setCurrentPage = (page) => {
    const targetPage = page === 'thankyou' ? 'thank-you' : page;
    setCurrentPageState(targetPage);
    const targetPath = targetPage === 'home' ? '/' : `/${targetPage}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ page: targetPage }, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPageState(getPageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const renderPage = () => {
    switch(currentPage) {
      case 'home':
        return <Home setPage={setCurrentPage} loanDraftRef={loanDraftRef} />;
      case 'auto-loans':
        return <AutoLoans setPage={setCurrentPage} />;
      case 'personal-loans':
        return <PersonalLoans setPage={setCurrentPage} />;
      case 'home-improvement':
        return <HomeImprovement setPage={setCurrentPage} />;
      case 'debt-consolidation':
        return <DebtConsolidation setPage={setCurrentPage} />;
      case 'emergency-loans':
        return <EmergencyLoans setPage={setCurrentPage} />;
      case 'apply':
        return (
          <Apply
            loanDraft={loanDraftRef.current}
            setPage={setCurrentPage}
            onSubmitted={(data) => {
              setSubmissionData(data);
              setCurrentPage('thank-you');
            }}
          />
        );
      case 'about':
        return <About />;
      case 'faq':
        return <FAQ />;
      case 'contact':
        return (
          <Contact
            setPage={setCurrentPage}
            onSubmitted={(data) => {
              setSubmissionData(data);
              setCurrentPage('thank-you');
            }}
          />
        );
      case 'thank-you':
        return <ThankYou setPage={setCurrentPage} submissionData={submissionData} />;
      default:
        return <Home setPage={setCurrentPage} loanDraftRef={loanDraftRef} />;
    }
  };

  return (
    <div className="app">
      <Navigation setPage={setCurrentPage} currentPage={currentPage} />
      <main className="main-content">
        {renderPage()}
      </main>
      <Footer setPage={setCurrentPage} />
    </div>
  );
}

export default App;
