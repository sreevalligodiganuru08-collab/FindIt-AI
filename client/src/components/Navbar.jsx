import React, { useState, useEffect } from 'react';

const Navbar = ({ user, currentPage, onNavigate, onLogout }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    return document.body.classList.contains('dark-theme');
  });

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    document.body.classList.toggle('dark-theme', savedTheme === 'dark');
    setIsDark(savedTheme === 'dark');
  }, []);

  const toggleTheme = () => {
    if (document.body.classList.contains('dark-theme')) {
      document.body.classList.remove('dark-theme');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.body.classList.add('dark-theme');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };
  const handleNav = (page, params = {}) => {
    onNavigate(page, params);
    setMobileOpen(false);
  };

  return (
    <nav className="site-nav" style={styles.nav}>
      <div style={styles.navContainer}>
        <div style={styles.brandRow}>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleNav('landing');
            }}
            className="navbar-brand"
            style={styles.logo}
          >
            <span className="brand-mark" aria-hidden="true">F</span>
            FindIt<span style={styles.logoAi}>.AI</span>
          </a>
          <button 
            style={styles.mobileToggle} 
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation"
          >
            <span aria-hidden="true">{mobileOpen ? 'Close' : 'Menu'}</span>
          </button>
        </div>

        <div className={`nav-links ${mobileOpen ? 'is-open' : ''}`} style={styles.navLinks}>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleNav('items');
            }}
            style={{
              ...styles.link,
              ...(currentPage === 'items' ? styles.activeLink : {}),
            }}
          >
            Browse Items
          </a>

          <button
            onClick={toggleTheme}
            style={styles.themeToggle}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle theme"
          >
            {isDark ? 'Light' : 'Dark'}
          </button>

          {user ? (
            <>
              {user.role === 'admin' && (
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('admin-dashboard');
                  }}
                  style={{
                    ...styles.link,
                    ...(currentPage === 'admin-dashboard' ? styles.activeLink : {}),
                    color: 'rgba(239, 68, 68, 0.95)',
                    fontWeight: 'bold',
                  }}
                >
                  🛡️ Admin Center
                </a>
              )}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('dashboard');
                }}
                style={{
                  ...styles.link,
                  ...(currentPage === 'dashboard' ? styles.activeLink : {}),
                }}
              >
                Dashboard
              </a>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('report');
                }}
                style={{
                  ...styles.link,
                  ...(currentPage === 'report' ? styles.activeLink : {}),
                }}
              >
                Report Item
              </a>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('chat');
                }}
                style={{
                  ...styles.link,
                  ...(currentPage === 'chat' ? styles.activeLink : {}),
                }}
              >
                Messages
              </a>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('recovered');
                }}
                style={{
                  ...styles.link,
                  ...(currentPage === 'recovered' ? styles.activeLink : {}),
                }}
              >
                Recovered
              </a>
              {user.role === 'admin' && (
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('admin');
                  }}
                  style={{
                    ...styles.link,
                    ...(currentPage === 'admin' ? styles.activeLink : {}),
                  }}
                >
                  Admin Panel
                </a>
              )}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('profile');
                }}
                style={{
                  ...styles.link,
                  ...(currentPage === 'profile' ? styles.activeLink : {}),
                }}
              >
                Settings
              </a>
              <div style={styles.userSection}>
                <span style={styles.userAvatar}>{user.avatar || user.username?.slice(0, 1)?.toUpperCase() || 'U'}</span>
                <span style={styles.username}>{user.username}</span>
                <button
                  onClick={onLogout}
                  className="btn btn-secondary"
                  style={styles.logoutBtn}
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={() => handleNav('auth')}
              className="btn btn-primary"
              style={styles.loginBtn}
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

const styles = {
  nav: {
    background: 'rgba(255, 255, 255, 0.78)',
    backdropFilter: 'blur(16px)',
    borderBottom: 'var(--border-glass)',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
    padding: '1rem 0',
  },
  navContainer: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 1.5rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  brandRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: 'auto',
  },
  logo: {
    fontSize: '1.5rem',
    fontWeight: '800',
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    transition: 'var(--transition)',
  },
  logoAi: {
    background: 'var(--grad-glow)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    fontWeight: '800',
  },
  mobileToggle: {
    display: 'none',
    background: 'none',
    color: 'var(--text-primary)',
    fontSize: '0.85rem',
    fontWeight: '700',
    cursor: 'pointer',
    padding: '0.45rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
    border: 'var(--border-glass)',
  },
  navLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
  },
  link: {
    color: 'var(--text-secondary)',
    textDecoration: 'none',
    fontSize: '0.95rem',
    fontWeight: '500',
    transition: 'var(--transition)',
    padding: '0.5rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
  },
  activeLink: {
    color: 'var(--text-primary)',
    background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.12), rgba(16, 185, 129, 0.12))',
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginLeft: '1rem',
    borderLeft: '1px solid rgba(99, 102, 241, 0.16)',
    paddingLeft: '1.5rem',
  },
  userAvatar: {
    fontSize: '1.25rem',
  },
  username: {
    fontWeight: '600',
    fontSize: '0.9rem',
    color: 'var(--text-primary)',
  },
  logoutBtn: {
    padding: '0.4rem 0.8rem',
    fontSize: '0.85rem',
  },
  loginBtn: {
    padding: '0.5rem 1.25rem',
    fontSize: '0.9rem',
  },
  themeToggle: {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.1)',
    color: 'var(--text-primary)',
    fontSize: '1rem',
    cursor: 'pointer',
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'var(--transition)',
    marginRight: '0.5rem',
    alignSelf: 'center',
  },
};

export default Navbar;
