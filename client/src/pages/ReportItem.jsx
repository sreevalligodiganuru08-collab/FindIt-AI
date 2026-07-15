import React, { useEffect, useState } from 'react';
import { itemsApi, uploadImages } from '../utils/api';

const CATEGORIES = [
  'Electronics',
  'Documents',
  'Pets',
  'Keys',
  'Clothing',
  'Bags & Backpacks',
  'Jewelry & Watches',
  'Others',
];

const ReportItem = ({ onNavigate }) => {
  const [type, setType] = useState('lost'); // 'lost' or 'found'
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Others');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [reward, setReward] = useState('');
  const [emergency, setEmergency] = useState(false);
  const [verificationQuestion, setVerificationQuestion] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    return () => {
      imagePreviews.forEach((src) => URL.revokeObjectURL(src));
    };
  }, [imagePreviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!title || !location || !description || !date) {
      setError('Please fill in all required fields');
      setLoading(false);
      return;
    }

    try {
      let uploadedUrls = [];
      if (imageFiles.length > 0) {
        const uploadRes = await uploadImages(imageFiles);
        uploadedUrls = uploadRes.urls || [];
      }

      const images = [...uploadedUrls, imageUrl].filter(Boolean);
      const payload = {
        title,
        description,
        category,
        type,
        date,
        location,
        image: images[0] || '',
        images,
        reward: Number(reward) || 0,
        emergency,
        verificationQuestion: type === 'found' ? verificationQuestion : '',
      };

      const res = await itemsApi.create(payload);
      if (res.success) {
        setSuccess(true);
        setTimeout(() => {
          onNavigate('dashboard');
        }, 2000);
      } else {
        setError(res.message || 'Failed to submit report');
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleFilesChange = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    imagePreviews.forEach((src) => URL.revokeObjectURL(src));
    setImageFiles(files);
    setImagePreviews(files.map((file) => URL.createObjectURL(file)));
  };

  return (
    <div style={styles.container}>
      <div className="glass-card" style={styles.card}>
        <div style={styles.header}>
          <h2>Report Lost or Found Item</h2>
          <p style={styles.subtitle}>
            Enter details below. Our AI engine will automatically scan for matching reports.
          </p>
        </div>

        {success && (
          <div className="text-success mb-3 text-center" style={styles.successAlert}>
            Item reported successfully. Routing back to dashboard...
          </div>
        )}

        {error && (
          <div className="text-danger mb-3 text-center" style={styles.errorAlert}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Type Toggle Buttons */}
          <div style={styles.toggleContainer}>
            <button
              type="button"
              style={{
                ...styles.toggleBtn,
                ...(type === 'lost' ? styles.toggleBtnActiveLost : {}),
              }}
              onClick={() => setType('lost')}
            >
              Lost Item
            </button>
            <button
              type="button"
              style={{
                ...styles.toggleBtn,
                ...(type === 'found' ? styles.toggleBtnActiveFound : {}),
              }}
              onClick={() => setType('found')}
            >
              Found Item
            </button>
          </div>

          <div className="grid-2">
            <div>
              <div className="form-group">
                <label className="form-label">Item Title *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Black Leather Wallet"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Date Lost or Found *</label>
                <input
                  type="date"
                  className="form-input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <div className="form-group">
                <label className="form-label">Location Details *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Chemistry Lab, Room 302"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Upload Images (Optional)</label>
                <input
                  type="file"
                  className="form-input"
                  accept="image/*"
                  multiple
                  onChange={handleFilesChange}
                />
                <small style={styles.helpText}>Up to 6 images, 5MB each.</small>
              </div>

              <div className="form-group">
                <label className="form-label">Image URL (Optional)</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="e.g. https://example.com/item.jpg"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
              </div>

              {type === 'found' && (
                <div className="form-group">
                  <label className="form-label">
                    Claim Verification Question (Optional)
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. What sticker is pasted on the back?"
                    value={verificationQuestion}
                    onChange={(e) => setVerificationQuestion(e.target.value)}
                  />
                  <small style={styles.helpText}>
                    This question is displayed to users claiming this item. They must provide the correct answer before you release it.
                  </small>
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Detailed Description *</label>
            <textarea
              className="form-input"
              rows="4"
              placeholder="Provide a detailed description (color, brand, distinguishing marks, contents if a bag, etc.). AI uses this heavily for matching."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ resize: 'vertical' }}
              required
            ></textarea>
          </div>

          {(imagePreviews.length > 0 || imageUrl) && (
            <div style={styles.previewGrid}>
              {imagePreviews.map((src) => (
                <img key={src} src={src} alt="Selected upload preview" style={styles.previewImage} />
              ))}
              {imageUrl && <img src={imageUrl} alt="External preview" style={styles.previewImage} />}
            </div>
          )}

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Reward Amount (Optional)</label>
              <input
                type="number"
                min="0"
                className="form-input"
                placeholder="0"
                value={reward}
                onChange={(e) => setReward(e.target.value)}
              />
            </div>

            <label style={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={emergency}
                onChange={(e) => setEmergency(e.target.checked)}
              />
              <span>Emergency mode</span>
            </label>
          </div>

          <div style={styles.actions}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate('dashboard')}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Uploading and submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const styles = {
  container: {
    paddingBottom: '3rem',
  },
  card: {
    maxWidth: '800px',
    margin: '0 auto',
  },
  header: {
    textAlign: 'center',
    marginBottom: '2rem',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    fontSize: '0.9rem',
    marginTop: '0.5rem',
  },
  toggleContainer: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '2rem',
  },
  toggleBtn: {
    flex: 1,
    padding: '1rem',
    border: 'var(--border-glass)',
    background: 'var(--bg-tertiary)',
    color: 'var(--text-secondary)',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '600',
    transition: 'var(--transition)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  },
  toggleBtnActiveLost: {
    background: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'var(--error)',
    color: '#dc2626',
    boxShadow: '0 0 15px rgba(239, 68, 68, 0.2)',
  },
  toggleBtnActiveFound: {
    background: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'var(--success)',
    color: '#047857',
    boxShadow: '0 0 15px rgba(16, 185, 129, 0.2)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
  },
  helpText: {
    display: 'block',
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '0.25rem',
    lineHeight: '1.3',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '1rem',
    marginTop: '1.5rem',
  },
  checkboxRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    color: 'var(--text-secondary)',
    marginTop: '1.7rem',
  },
  previewGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '0.75rem',
    marginBottom: '1.5rem',
  },
  previewImage: {
    width: '100%',
    height: '110px',
    objectFit: 'cover',
    borderRadius: 'var(--radius-sm)',
    border: 'var(--border-glass)',
  },
  successAlert: {
    background: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.75rem',
  },
  errorAlert: {
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.75rem',
  },
};

export default ReportItem;
