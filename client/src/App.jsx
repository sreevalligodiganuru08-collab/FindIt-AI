import React, { Suspense, lazy, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import Navbar from './components/Navbar';

const Auth = lazy(() => import('./pages/Auth'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ReportItem = lazy(() => import('./pages/ReportItem'));
const ItemsList = lazy(() => import('./pages/ItemsList'));
const ItemDetails = lazy(() => import('./pages/ItemDetails'));
const Chat = lazy(() => import('./pages/Chat'));
const ProfileSettings = lazy(() => import('./pages/ProfileSettings'));
const RecoveredItems = lazy(() => import('./pages/RecoveredItems'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const Landing = lazy(() => import('./pages/Landing'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

const PageLoader = ({ label = 'Loading workspace...' }) => (
  <div style={styles.loaderContainer} aria-live="polite">
    <div style={styles.spinner}></div>
    <p style={styles.loaderText}>{label}</p>
  </div>
);

const AppContent = () => {
  const { user, loading, logout } = useAuth();
  
  // Custom SPA Router state
  const [currentPage, setCurrentPage] = useState('landing'); // default page is Landing Page
  const [pageParams, setPageParams] = useState({});

  const handleNavigate = (page, params = {}) => {
    setCurrentPage(page);
    setPageParams(params);
  };

  const handleLogout = () => {
    logout();
    handleNavigate('landing');
  };

  // Helper to guard private pages
  const renderProtectedRoute = (Component, props = {}) => {
    if (loading) {
      return <PageLoader />;
    }
    if (!user) {
      return <Auth onAuthSuccess={() => handleNavigate(currentPage, pageParams)} />;
    }
    return <Component {...props} user={user} onNavigate={handleNavigate} />;
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return <Landing onNavigate={handleNavigate} />;

      case 'admin-login':
        if (user && user.role === 'admin') {
          handleNavigate('admin-dashboard');
          return null;
        }
        return <AdminLogin onNavigate={handleNavigate} />;

      case 'admin-dashboard':
        if (loading) return <PageLoader />;
        if (!user || user.role !== 'admin') {
          return <AdminLogin onNavigate={handleNavigate} />;
        }
        return <AdminDashboard onNavigate={handleNavigate} />;

      case 'auth':
        if (user) {
          handleNavigate('dashboard');
          return null;
        }
        return <Auth onAuthSuccess={() => handleNavigate('dashboard')} />;
      
      case 'dashboard':
        return renderProtectedRoute(Dashboard);
        
      case 'report':
        return renderProtectedRoute(ReportItem);
        
      case 'items':
        return <ItemsList user={user} onNavigate={handleNavigate} />;
        
      case 'item-details':
        return (
          <ItemDetails
            itemId={pageParams.id}
            currentUser={user}
            onNavigate={handleNavigate}
          />
        );
        
      case 'chat':
        return renderProtectedRoute(Chat, {
          initialItemId: pageParams.itemId,
          initialOtherUserId: pageParams.otherUserId,
          currentUser: user,
        });

      case 'recovered':
        return renderProtectedRoute(RecoveredItems);

      case 'admin':
        return renderProtectedRoute(AdminPanel);

      case 'profile':
        return renderProtectedRoute(ProfileSettings);
        
      default:
        return <Landing onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="app-container">
      <Navbar
        user={user}
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />
      <main className="main-content">
        <Suspense fallback={<PageLoader />}>
          {renderPage()}
        </Suspense>
      </main>
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

const styles = {
  loaderContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '60vh',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid rgba(99, 102, 241, 0.1)',
    borderTop: '4px solid var(--accent-primary)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  loaderText: {
    marginTop: '1rem',
    color: 'var(--text-secondary)',
  },
};

export default App;
