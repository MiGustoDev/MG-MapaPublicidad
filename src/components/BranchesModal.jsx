import { useState } from 'react';
import { Store, Trash2, X, Plus, Loader2 } from 'lucide-react';

export function BranchesModal({
  isOpen,
  onClose,
  branches,
  canEdit,
  onAddBranch,
  onDeleteBranch,
}) {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ name: '', lat: '', lng: '' });
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    setFieldErrors({ name: '', lat: '', lng: '' });
    setErrorMsg('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = { name: '', lat: '', lng: '' };
    const latNum = Number(lat);
    const lngNum = Number(lng);

    if (!name.trim()) {
      nextErrors.name = 'Ingresá el nombre del local.';
    }
    if (lat === '' || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      nextErrors.lat = 'Latitud inválida (-90 a 90).';
    }
    if (lng === '' || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      nextErrors.lng = 'Longitud inválida (-180 a 180).';
    }

    if (nextErrors.name || nextErrors.lat || nextErrors.lng) {
      setFieldErrors(nextErrors);
      setErrorMsg('');
      return;
    }

    setFieldErrors({ name: '', lat: '', lng: '' });
    setErrorMsg('');
    setSaving(true);
    try {
      await onAddBranch({
        name: name.trim(),
        address: address.trim(),
        lat: Number(latNum.toFixed(6)),
        lng: Number(lngNum.toFixed(6)),
      });
      setName('');
      setAddress('');
      setLat('');
      setLng('');
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo agregar el local.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className="modal-card"
        style={{ maxWidth: 440 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Store size={17} style={{ color: 'var(--brand)' }} />
            <h2 className="modal-title">Locales Mi Gusto</h2>
          </div>
          <button type="button" className="btn-icon" onClick={handleClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="modal-body">
          {canEdit && (
            <>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Sumá sucursales al mapa para visualizar su radio de cobertura respecto a las pautas.
              </p>

              <div className="form-group">
                <label className="form-label">
                  Nombre del local <span className="required-star">*</span>
                </label>
                <input
                  className={`form-input ${fieldErrors.name ? 'input-error' : ''}`}
                  placeholder="Ej: Palermo Soho"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                    if (errorMsg) setErrorMsg('');
                  }}
                />
                {fieldErrors.name && (
                  <span className="field-error-text">{fieldErrors.name}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Dirección</label>
                <input
                  className="form-input"
                  placeholder="Ej: Honduras 4800, CABA"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    Latitud <span className="required-star">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    className={`form-input ${fieldErrors.lat ? 'input-error' : ''}`}
                    placeholder="-34.588"
                    value={lat}
                    onChange={(e) => {
                      setLat(e.target.value);
                      if (fieldErrors.lat) setFieldErrors((prev) => ({ ...prev, lat: '' }));
                      if (errorMsg) setErrorMsg('');
                    }}
                  />
                  {fieldErrors.lat && (
                    <span className="field-error-text">{fieldErrors.lat}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Longitud <span className="required-star">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    className={`form-input ${fieldErrors.lng ? 'input-error' : ''}`}
                    placeholder="-58.426"
                    value={lng}
                    onChange={(e) => {
                      setLng(e.target.value);
                      if (fieldErrors.lng) setFieldErrors((prev) => ({ ...prev, lng: '' }));
                      if (errorMsg) setErrorMsg('');
                    }}
                  />
                  {fieldErrors.lng && (
                    <span className="field-error-text">{fieldErrors.lng}</span>
                  )}
                </div>
              </div>

              {errorMsg && <div className="field-error-text">{errorMsg}</div>}
            </>
          )}

          {branches.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '10px 8px 4px',
                fontSize: 12.5,
                color: 'var(--text-muted)',
              }}
            >
              Todavía no hay locales cargados.
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                maxHeight: 200,
                overflowY: 'auto',
                borderTop: '1px solid var(--border)',
                marginTop: 4,
              }}
            >
              {branches.map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '9px 2px',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{b.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {b.address || `${b.lat}, ${b.lng}`}
                    </div>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      className="btn-icon"
                      title="Eliminar local"
                      onClick={() => onDeleteBranch(b.id)}
                    >
                      <Trash2 size={14} style={{ color: '#dc2626' }} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="modal-footer" style={{ margin: '6px -20px -16px' }}>
            {canEdit && (
              <button type="submit" className="btn btn-primary btn-pill" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 size={14} className="spin" /> Guardando...
                  </>
                ) : (
                  <>
                    <Plus size={14} /> Agregar local
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-pill"
              onClick={handleClose}
              disabled={saving}
            >
              Cerrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
