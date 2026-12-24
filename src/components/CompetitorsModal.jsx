import { useState } from 'react';
import { Swords, Trash2, X, Plus, Loader2 } from 'lucide-react';

export function CompetitorsModal({
  isOpen,
  onClose,
  competitors,
  canEdit,
  onAddCompetitor,
  onDeleteCompetitor,
}) {
  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    setErrorMsg('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const latNum = Number(lat);
    const lngNum = Number(lng);

    if (!brand.trim()) {
      setErrorMsg('Ingresá el nombre de la marca.');
      return;
    }
    if (lat === '' || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      setErrorMsg('Latitud inválida (-90 a 90).');
      return;
    }
    if (lng === '' || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      setErrorMsg('Longitud inválida (-180 a 180).');
      return;
    }

    setErrorMsg('');
    setSaving(true);
    try {
      await onAddCompetitor({
        brand: brand.trim(),
        name: name.trim(),
        address: address.trim(),
        lat: Number(latNum.toFixed(6)),
        lng: Number(lngNum.toFixed(6)),
      });
      setBrand('');
      setName('');
      setAddress('');
      setLat('');
      setLng('');
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo agregar el local de competencia.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className="modal-card"
        style={{ maxWidth: 460 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Swords size={17} style={{ color: '#7c3aed' }} />
            <h2 className="modal-title">Locales de Competencia</h2>
          </div>
          <button type="button" className="btn-icon" onClick={handleClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="modal-body">
          {canEdit && (
            <>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Agregá locales de marcas competidoras para visualizarlos en el mapa junto a Mi Gusto y las pautas.
              </p>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    Marca <span className="required-star">*</span>
                  </label>
                  <input
                    className="form-input"
                    placeholder="Ej: La Americana, Tomasso..."
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Sucursal / Zona</label>
                  <input
                    className="form-input"
                    placeholder="Ej: Belgrano"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Dirección</label>
                <input
                  className="form-input"
                  placeholder="Ej: Av. Cabildo 1800, CABA"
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
                    className="form-input"
                    placeholder="-34.5623"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Longitud <span className="required-star">*</span>
                  </label>
                  <input
                    className="form-input"
                    placeholder="-58.4562"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                  />
                </div>
              </div>

              {errorMsg && (
                <div
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    padding: '8px 10px',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                >
                  {errorMsg}
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <Loader2 size={14} className="spin" /> : <Plus size={14} />}
                {saving ? 'Guardando...' : 'Agregar competencia'}
              </button>
            </>
          )}

          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>
              Cargados ({competitors.length})
            </div>
            {competitors.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '10px 0' }}>
                Todavía no hay locales de competencia cargados.
              </div>
            ) : (
              competitors.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: '#fafafa',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: '#111827' }}>
                      {c.brand}
                      {c.name ? ` · ${c.name}` : ''}
                    </div>
                    {c.address && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {c.address}
                      </div>
                    )}
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      className="btn-icon"
                      title="Eliminar"
                      onClick={() => onDeleteCompetitor(c.id)}
                      style={{ color: '#dc2626' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
