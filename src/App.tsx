

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { BrowseJobsPage } from './pages/BrowseJobsPage.tsx';
import { FindFreelancersPage } from './pages/FindFreelancersPage.tsx';
import { PostJobPage } from './pages/PostJobPage.tsx';
import { ContractDetailPage } from './pages/ContractDetailPage.tsx';
import { FreelancerDashboard } from './pages/FreelancerDashboard.tsx';
import { ClientDashboard } from './pages/ClientDashboard.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { MessagesPage } from './pages/MessagesPage.tsx';
import { AuthModal } from './pages/AuthModal.tsx';
import { DocumentationModal } from './components/DocumentationModal.tsx';

function MainApp() {
  const { user } = useAuth();
  const [currentView, setCurrentView] = useState<string>('home');
  const [viewParams, setViewParams] = useState<any>({});
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [showDocsModal, setShowDocsModal] = useState<boolean>(false);

  const navigateTo = (view: string, params: any = {}) => {
    setCurrentView(view);
    setViewParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      
      {/* Top Navbar adhering to Top Bar Contract */}
      <Navbar
        currentView={currentView}
        onNavigate={navigateTo}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onOpenDocs={() => setShowDocsModal(true)}
      />

      {/* Main View Router */}
      <main className="flex-1">
        {currentView === 'home' && (
          <HomePage
            onNavigate={navigateTo}
            onOpenJobDetail={(jobId) => navigateTo('jobs', { selectedJobId: jobId })}
            onOpenFreelancerProfile={(profileId) => navigateTo('freelancers', { selectedProfileId: profileId })}
          />
        )}

        {currentView === 'jobs' && (
          <BrowseJobsPage
            initialSearch={viewParams.search}
            initialCategory={viewParams.category}
            onOpenContract={(cId) => navigateTo('contract', { contractId: cId })}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
          />
        )}

        {currentView === 'freelancers' && (
          <FindFreelancersPage
            initialProfileId={viewParams.selectedProfileId}
            onNavigateToPostJob={() => navigateTo('post-job')}
          />
        )}

        {currentView === 'post-job' && (
          <PostJobPage
            onSuccess={(jobId) => navigateTo('jobs', { selectedJobId: jobId })}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
          />
        )}

        {currentView === 'contract' && (
          <ContractDetailPage
            contractId={viewParams.contractId || 1}
            onNavigateToMessages={() => navigateTo('messages')}
          />
        )}

        {currentView === 'dashboard' && (
          <>
            {user?.role === 'admin' ? (
              <AdminDashboard />
            ) : user?.role === 'client' ? (
              <ClientDashboard
                onOpenContract={(cId) => navigateTo('contract', { contractId: cId })}
                onNavigateToPostJob={() => navigateTo('post-job')}
                onNavigateToMessages={() => navigateTo('messages')}
              />
            ) : (
              <FreelancerDashboard
                onOpenContract={(cId) => navigateTo('contract', { contractId: cId })}
                onNavigateToJobs={() => navigateTo('jobs')}
              />
            )}
          </>
        )}

        {currentView === 'admin' && <AdminDashboard />}

        {currentView === 'messages' && <MessagesPage />}
      </main>

      {/* Footer */}
      <Footer
        onOpenDocs={() => setShowDocsModal(true)}
        onNavigate={navigateTo}
      />

      {/* Auth Modal */}
      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
        />
      )}

      {/* FYP Software Engineering Documentation Modal */}
      {showDocsModal && (
        <DocumentationModal onClose={() => setShowDocsModal(false)} />
      )}

    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </LanguageProvider>
  );
}
