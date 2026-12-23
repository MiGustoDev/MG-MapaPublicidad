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
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!name.trim()) {
      setErrorMsg('Ingresá el nombre del local.');
      return;
    }
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90 || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      setErrorMsg('Ingresá coordenadas válidas (ej: -34.595, -58.415).');
      return;
    }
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
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Store size={18} style={{ color: 'var(--brand)' }} />
            <h2 className="modal-title">Locales Mi Gusto ({branches.length})</h2>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {canEdit && (
            <form
              onSubmit={handleSubmit}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: 12,
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>
                Sumar sucursal al mapa
              </div>
              {errorMsg && (
                <div style={{ fontSize: 12, color: '#b91c1c', fontWeight: 500 }}>{errorMsg}</div>
              )}
              <input
                className="form-input"
                placeholder="Nombre (ej: Palermo Soho)"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <input
                className="form-input"
                placeholder="Dirección (opcional)"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              <div className="form-row">
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  placeholder="Latitud (ej: -34.588)"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                />
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  placeholder="Longitud (ej: -58.426)"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <Loader2 size={14} className="spin" /> : <Plus size={14} />}
                {saving ? 'Guardando...' : 'Agregar local'}
              </button>
            </form>
          )}

          {branches.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '18px 8px', fontSize: 12.5, color: 'var(--text-muted)' }}>
              Todavía no hay locales cargados.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
              {branches.map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: '#fff',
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
        </div>
      </div>
    </div>
  );
}
