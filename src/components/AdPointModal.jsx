import { useRef, useState } from 'react';
import { X, Upload, Trash2, Loader2, Calendar } from 'lucide-react';
import { AD_TYPES, PHYSICAL_STATUSES, adPointsService } from '../services/adPointsService';

const EMPTY_FORM = {
  title: '',
  description: '',
  address: '',
  type: AD_TYPES[0],
  provider: '',
  campaign: '',
  monthlyCost: '',
  physicalStatus: 'ok',
  startDate: '',
  endDate: '',
  imageUrl: '',
  notes: '',
  lat: -34.6037,
  lng: -58.3816,
};

function getInitialForm(initialPoint, initialCoords) {
  if (initialPoint) {
    return { ...EMPTY_FORM, ...initialPoint };
  }
  if (initialCoords) {
    return {
      ...EMPTY_FORM,
      address: initialCoords.address || '',
      lat: Number(initialCoords.lat.toFixed(6)),
      lng: Number(initialCoords.lng.toFixed(6)),
    };
  }
  return EMPTY_FORM;
}

function isoToDmy(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
}

function DateInputDMY({ value, onChange }) {
  const hiddenInputRef = useRef(null);

  const openPicker = () => {
    if (hiddenInputRef.current?.showPicker) {
      hiddenInputRef.current.showPicker();
    } else {
      hiddenInputRef.current?.click();
    }
  };

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
      <input
        type="text"
        readOnly
        className="form-input"
        placeholder="dd/mm/aaaa"
        value={isoToDmy(value)}
        onClick={openPicker}
        style={{ cursor: 'pointer', paddingRight: 34 }}
      />
      <button
        type="button"
        onClick={openPicker}
        aria-label="Elegir fecha"
        style={{
          position: 'absolute',
          right: 8,
          background: 'transparent',
          border: 'none',
          color: '#6b7280',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Calendar size={15} />
      </button>
      <input
        ref={hiddenInputRef}
        type="date"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          pointerEvents: 'none',
          width: '100%',
        }}
        tabIndex={-1}
      />
    </div>
  );
}

function AdPointModalForm({ onClose, onSave, initialPoint, initialCoords }) {
  const [form, setForm] = useState(() => getInitialForm(initialPoint, initialCoords));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploading(true);
    try {
      const url = await adPointsService.uploadImage(file);
      handleChange('imageUrl', url);
    } catch (err) {
      setErrorMsg(`Error subiendo imagen: ${err.message || err}`);
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setErrorMsg('Por favor ingresá un título.');
      return;
    }
    const latNum = Number(form.lat);
    const lngNum = Number(form.lng);
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90 || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      setErrorMsg('Ingresá coordenadas válidas (latitud entre -90 y 90, longitud entre -180 y 180).');
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setErrorMsg('La fecha de vencimiento no puede ser anterior a la fecha de inicio.');
      return;
    }
    setErrorMsg('');
    setSaving(true);
    try {
      await onSave({ ...form, lat: Number(latNum.toFixed(6)), lng: Number(lngNum.toFixed(6)) });
    } catch (err) {
      setErrorMsg(`No se pudo guardar: ${err.message || 'Revisá la consola o Supabase.'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {initialPoint ? 'Editar punto de publicidad' : 'Nuevo punto de publicidad'}
          </h2>
          <button className="btn-icon" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Latitud</label>
              <input
                type="number"
                step="any"
                className="form-input"
                value={form.lat}
                onChange={(e) => handleChange('lat', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Longitud</label>
              <input
                type="number"
                step="any"
                className="form-input"
                value={form.lng}
                onChange={(e) => handleChange('lng', e.target.value)}
              />
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                padding: '9px 12px',
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              {errorMsg}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Título *</label>
            <input
              className="form-input"
              required
              placeholder="Ej: Cartel Av. Santa Fe y Pueyrredón"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Descripción</label>
            <textarea
              className="form-textarea"
              placeholder="Detalles de visibilidad, orientación, formato..."
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tipo de publicidad</label>
              <select
                className="form-select"
                value={form.type}
                onChange={(e) => handleChange('type', e.target.value)}
              >
                {AD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Proveedor</label>
              <input
                className="form-input"
                placeholder="Ej: Atacama, Sarmiento..."
                value={form.provider}
                onChange={(e) => handleChange('provider', e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Campaña / Motivo</label>
              <input
                className="form-input"
                placeholder="Ej: Empanadas, Franquicias..."
                value={form.campaign}
                onChange={(e) => handleChange('campaign', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Inversión mensual ($ ARS)</label>
              <input
                type="number"
                min="0"
                step="any"
                className="form-input"
                placeholder="Ej: 450000"
                value={form.monthlyCost}
                onChange={(e) => handleChange('monthlyCost', e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Estado físico del soporte</label>
            <select
              className="form-select"
              value={form.physicalStatus || 'ok'}
              onChange={(e) => handleChange('physicalStatus', e.target.value)}
            >
              {PHYSICAL_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Dirección / Referencia</label>
            <input
              className="form-input"
              placeholder="Ej: Av. Cabildo 2100, CABA"
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Fecha de inicio (dd/mm/aaaa)</label>
              <DateInputDMY
                value={form.startDate}
                onChange={(val) => handleChange('startDate', val)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Fecha de vencimiento (dd/mm/aaaa)</label>
              <DateInputDMY
                value={form.endDate}
                onChange={(val) => handleChange('endDate', val)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Imagen de la publicidad</label>
            <div className="image-preview-box">
              {form.imageUrl && (
                <div style={{ position: 'relative' }}>
                  <img src={form.imageUrl} alt="Vista previa" />
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ position: 'absolute', top: 6, right: 6, padding: '4px 8px' }}
                    onClick={() => handleChange('imageUrl', '')}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <label className="btn btn-secondary" style={{ fontSize: 12 }}>
                  {uploading ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
                  {uploading ? 'Subiendo...' : 'Subir foto'}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    disabled={uploading}
                    onChange={handleFileUpload}
                  />
                </label>
                <input
                  className="form-input"
                  style={{ flex: 1, minWidth: 160 }}
                  placeholder="O pegar URL de imagen..."
                  value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl}
                  onChange={(e) => handleChange('imageUrl', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Notas de seguimiento</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: 54 }}
              placeholder="Ej: Contactar proveedor 10 días antes para renovar..."
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
            />
          </div>

          <div className="modal-footer" style={{ margin: '6px -20px -16px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={uploading || saving}>
              {saving ? 'Guardando...' : initialPoint ? 'Guardar cambios' : 'Agregar punto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdPointModal({ isOpen, onClose, onSave, initialPoint, initialCoords }) {
  if (!isOpen) return null;
  const modalKey = initialPoint?.id || `${initialCoords?.lat ?? 'default'}-${initialCoords?.lng ?? 'default'}`;
  return (
    <AdPointModalForm
      key={modalKey}
      onClose={onClose}
      onSave={onSave}
      initialPoint={initialPoint}
      initialCoords={initialCoords}
    />
  );
}
