import { Analytics } from '@vercel/analytics/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { IpoProvider } from '@/context/IpoContext';
import { AllotmentPage } from '@/pages/AllotmentPage';
import { CalculatorPage } from '@/pages/CalculatorPage';
import { GuidesPage } from '@/pages/GuidesPage';
import { HomePage } from '@/pages/HomePage';
import { IpoDetailPage } from '@/pages/IpoDetailPage';
import { AboutPage, DisclaimerPage, PrivacyPage } from '@/pages/TrustPages';

export function App() {
  return (
    <BrowserRouter>
      <IpoProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/ipo/:slug" element={<IpoDetailPage />} />
            <Route path="/allotment" element={<AllotmentPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/guides" element={<GuidesPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/disclaimer" element={<DisclaimerPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </IpoProvider>
      <Analytics />
    </BrowserRouter>
  );
}

export default App;
