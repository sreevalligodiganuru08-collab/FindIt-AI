import React, { useCallback, useEffect, useState } from 'react';
import { itemsApi, savedSearchesApi } from '../utils/api';

const CATEGORIES = [
  'All',
  'Electronics',
  'Documents',
  'Pets',
  'Keys',
  'Clothing',
  'Bags & Backpacks',
  'Jewelry & Watches',
  'Others',
];

const ItemsList = ({ user, onNavigate }) => {
  const [items, setItems] = useState([]);
  const [savedSearches, setSavedSearches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filters state
  const [search, setSearch] = useState('');
  const [type, setType] = useState(''); // '' (all), 'lost', 'found'
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('');
  const [savingSearch, setSavingSearch] = useState(false);
  const [statusFilter, setStatusFilter] = useState('active');

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const filters = {};
      if (search) filters.search = search;
      if (type) filters.type = type;
      if (category && category !== 'All') filters.category = category;
      if (location) filters.location = location;
      filters.status = statusFilter;

      const res = await itemsApi.getAll(filters);
      if (res.success) {
        setItems(res.data);
      }
    } catch (err) {
      setError('Failed to fetch items directory.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [category, location, search, type, statusFilter]);

  useEffect(() => {
    // Initial fetch
    fetchItems();
  }, [fetchItems]); // Auto fetch on toggle/dropdown updates

  useEffect(() => {
    if (!user) return;
    savedSearchesApi
      .getAll()
      .then((res) => {
        if (res.success) setSavedSearches(res.data);
      })
      .catch(() => {});
  }, [user]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchItems();
  };

  const primaryImage = (item) => item.images?.[0] || item.image;

  const handleSaveSearch = async () => {
    if (!user) {
      onNavigate('auth');
      return;
    }

    setSavingSearch(true);
    try {
      const name = search || location || `${type || 'All'} ${category}`;
      const res = await savedSearchesApi.create({
        name,
        filters: { search, type, category, location },
      });
      if (res.success) setSavedSearches((current) => [res.data, ...current]);
    } catch (err) {
      setError(err.message || 'Failed to save search.');
    } finally {
      setSavingSearch(false);
    }
  };

  const applySavedSearch = (savedSearch) => {
    setSearch(savedSearch.filters?.search || '');
    setType(savedSearch.filters?.type || '');
    setCategory(savedSearch.filters?.category || 'All');
    setLocation(savedSearch.filters?.location || '');
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Browse Items</h1>
        <p style={styles.subtitle}>
          Search through all active lost and found reports submitted by our community.
        </p>
      </div>

      {/* Filter panel */}
      <div className="glass-card mb-4" style={styles.filterCard}>
        <form onSubmit={handleSearchSubmit} style={styles.filterForm}>
          <div style={styles.searchRow}>
            <div style={{ flex: 2, minWidth: '200px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Search keywords (e.g. key, wallet, iPhone)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div style={{ flex: 1, minWidth: '150px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Location (e.g. Library, Gym)..."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={styles.searchBtn}>
              Search
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleSaveSearch} disabled={savingSearch}>
              {savingSearch ? 'Saving...' : 'Save Search'}
            </button>
          </div>

          <div style={styles.optionsRow}>
            {/* Type Selector Tabs */}
            <div style={styles.typeTabs}>
              <button
                type="button"
                style={{
                  ...styles.tabBtn,
                  ...(!type && statusFilter === 'active' ? styles.tabBtnActive : {}),
                }}
                onClick={() => { setType(''); setStatusFilter('active'); }}
              >
                All Reports
              </button>
              <button
                type="button"
                style={{
                  ...styles.tabBtn,
                  ...(type === 'lost' && statusFilter === 'active' ? styles.tabBtnActiveLost : {}),
                }}
                onClick={() => { setType('lost'); setStatusFilter('active'); }}
              >
                Lost
              </button>
              <button
                type="button"
                style={{
                  ...styles.tabBtn,
                  ...(type === 'found' && statusFilter === 'active' ? styles.tabBtnActiveFound : {}),
                }}
                onClick={() => { setType('found'); setStatusFilter('active'); }}
              >
                Found
              </button>
              <button
                type="button"
                style={{
                  ...styles.tabBtn,
                  ...(statusFilter === 'resolved' ? styles.tabBtnActiveFound : {}),
                }}
                onClick={() => { setType(''); setStatusFilter('resolved'); }}
              >
                ✅ Recovered
              </button>
            </div>

            {/* Category Dropdown */}
            <div style={styles.categoryWrap}>
              <label className="form-label" style={{ marginBottom: 0, marginRight: '0.75rem' }}>
                Category:
              </label>
              <select
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '180px', padding: '0.5rem' }}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {user && savedSearches.length > 0 && (
            <div style={styles.savedSearchRow}>
              {savedSearches.slice(0, 5).map((savedSearch) => (
                <button
                  type="button"
                  key={savedSearch._id}
                  className="btn btn-secondary"
                  style={styles.savedSearchButton}
                  onClick={() => applySavedSearch(savedSearch)}
                >
                  {savedSearch.name}
                </button>
              ))}
            </div>
          )}
        </form>
      </div>

      {error && <div className="text-danger mb-3 text-center">{error}</div>}

      {/* Item Display Grid */}
      {loading ? (
        <div style={styles.loaderContainer}>
          <div style={styles.spinner}></div>
          <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>Searching directory...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card" style={styles.emptyCard}>
          <span>Search</span>
          <h3>No items found</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Try expanding your search criteria or modifying your filters.
          </p>
        </div>
      ) : (
        <div className="grid-3">
          {items.map((item) => (
            <div
              key={item._id}
              className="glass-card"
              style={styles.itemCard}
              onClick={() => onNavigate('item-details', { id: item._id })}
            >
              {primaryImage(item) ? (
                <div style={styles.imageContainer}>
                  <img src={primaryImage(item)} alt={item.title} style={styles.itemImg} loading="lazy" />
                </div>
              ) : (
                <div
                  style={{
                    ...styles.imageContainer,
                    ...styles.placeholderImg,
                    background:
                      item.type === 'lost'
                        ? 'rgba(239, 68, 68, 0.05)'
                        : 'rgba(16, 185, 129, 0.05)',
                    borderBottom:
                      item.type === 'lost'
                        ? '1px solid rgba(239, 68, 68, 0.1)'
                        : '1px solid rgba(16, 185, 129, 0.1)',
                  }}
                >
                  <span style={styles.placeholderIcon}>
                    {item.type === 'lost' ? 'Lost' : 'Found'}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    No photo provided
                  </span>
                </div>
              )}

              <div style={styles.cardContent}>
                <div style={styles.cardHeaderRow}>
                  <span className={`badge badge-${item.type}`}>{item.type}</span>
                  <span className="badge badge-glow" style={{ fontSize: '0.65rem' }}>
                    {item.category}
                  </span>
                </div>
                {item.emergency && <span className="badge badge-lost" style={{ marginBottom: '0.5rem' }}>urgent</span>}

                <h3 style={styles.itemTitle}>{item.title}</h3>
                <p style={styles.itemDesc}>
                  {item.description.length > 100
                    ? `${item.description.substring(0, 95)}...`
                    : item.description}
                </p>

                <div style={styles.cardFooter}>
                  <div style={styles.footerDetail}>
                    Location: <span style={styles.footerText}>{item.location}</span>
                  </div>
                  <div style={styles.footerDetail}>
                    Date:{' '}
                    <span style={styles.footerText}>
                      {new Date(item.date).toLocaleDateString()}
                    </span>
                  </div>
                  <div style={styles.reporterRow}>
                    <span style={styles.reporterAvatar}>{item.reporter?.avatar || item.reporter?.username?.slice(0, 1)?.toUpperCase() || 'U'}</span>
                    <span style={styles.reporterName}>By {item.reporter?.username}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    paddingBottom: '3rem',
  },
  header: {
    textAlign: 'center',
    marginBottom: '2.5rem',
  },
  title: {
    fontSize: '2.5rem',
    background: 'var(--grad-main)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    marginTop: '0.25rem',
  },
  filterCard: {
    padding: '1.5rem',
  },
  filterForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  searchRow: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  searchBtn: {
    padding: '0.75rem 2rem',
  },
  optionsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  typeTabs: {
    display: 'flex',
    background: 'var(--bg-primary)',
    borderRadius: 'var(--radius-md)',
    padding: '0.25rem',
    border: 'var(--border-glass)',
  },
  tabBtn: {
    padding: '0.5rem 1rem',
    border: 'none',
    background: 'none',
    color: 'var(--text-secondary)',
    fontWeight: '600',
    fontSize: '0.85rem',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    transition: 'var(--transition)',
  },
  tabBtnActive: {
    background: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
  },
  tabBtnActiveLost: {
    background: 'rgba(239, 68, 68, 0.15)',
    color: '#dc2626',
  },
  tabBtnActiveFound: {
    background: 'rgba(16, 185, 129, 0.15)',
    color: '#047857',
  },
  categoryWrap: {
    display: 'flex',
    alignItems: 'center',
  },
  savedSearchRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  savedSearchButton: {
    padding: '0.4rem 0.75rem',
    fontSize: '0.8rem',
  },
  loaderContainer: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '40vh',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid rgba(99, 102, 241, 0.1)',
    borderTop: '4px solid var(--accent-primary)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  emptyCard: {
    textAlign: 'center',
    padding: '4rem 2rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  },
  itemCard: {
    padding: 0,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    cursor: 'pointer',
    height: '100%',
  },
  imageContainer: {
    width: '100%',
    height: '180px',
    overflow: 'hidden',
  },
  itemImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transition: 'var(--transition)',
  },
  placeholderImg: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.25rem',
  },
  placeholderIcon: {
    fontSize: '2.5rem',
  },
  cardContent: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
  },
  cardHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  itemTitle: {
    fontSize: '1.15rem',
    marginBottom: '0.5rem',
    lineHeight: '1.3',
  },
  itemDesc: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    marginBottom: '1rem',
    flex: 1,
  },
  cardFooter: {
    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
    paddingTop: '0.75rem',
    marginTop: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  footerDetail: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  },
  footerText: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  reporterRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginTop: '0.5rem',
    paddingTop: '0.5rem',
    borderTop: '1px dotted rgba(255, 255, 255, 0.05)',
  },
  reporterAvatar: {
    fontSize: '1rem',
  },
  reporterName: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    fontWeight: '500',
  },
};

export default ItemsList;
