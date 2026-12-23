import { useLayoutEffect, useRef, useState } from 'react';
import { X, Upload, Trash2, Loader2, MapPin } from 'lucide-react';
import { AD_TYPES, PHYSICAL_STATUSES, adPointsService } from '../services/adPointsService';
import { FilterDropdown } from './FilterDropdown';
import { DatePickerField } from './DatePickerField';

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

function AutoTextarea({ value, onChange, placeholder, minRows = 2 }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={minRows}
      className="form-textarea auto-grow"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
    />
  );
}

function AdPointModalForm({ onClose, onSave, initialPoint, initialCoords }) {
  const [form, setForm] = useState(() => getInitialForm(initialPoint, initialCoords));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ title: '', lat: '', lng: '', dates: '' });
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === 'title' && fieldErrors.title) {
      setFieldErrors((prev) => ({ ...prev, title: '' }));
    }
    if (field === 'lat' && fieldErrors.lat) {
      setFieldErrors((prev) => ({ ...prev, lat: '' }));
    }
    if (field === 'lng' && fieldErrors.lng) {
      setFieldErrors((prev) => ({ ...prev, lng: '' }));
    }
    if ((field === 'startDate' || field === 'endDate') && fieldErrors.dates) {
      setFieldErrors((prev) => ({ ...prev, dates: '' }));
    }
    if (errorMsg) setErrorMsg('');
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
    const nextErrors = { title: '', lat: '', lng: '', dates: '' };
    const latNum = Number(form.lat);
    const lngNum = Number(form.lng);

    if (!form.title.trim()) {
      nextErrors.title = 'Ingresá un título para identificar el punto.';
    }
    if (form.lat === '' || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      nextErrors.lat = 'Latitud inválida (-90 a 90).';
    }
    if (form.lng === '' || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      nextErrors.lng = 'Longitud inválida (-180 a 180).';
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      nextErrors.dates = 'El vencimiento no puede ser anterior al inicio.';
    }

    if (nextErrors.title || nextErrors.lat || nextErrors.lng || nextErrors.dates) {
      setFieldErrors(nextErrors);
      setErrorMsg('');
      return;
    }

    setFieldErrors({ title: '', lat: '', lng: '', dates: '' });
    setErrorMsg('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        lat: Number(latNum.toFixed(6)),
        lng: Number(lngNum.toFixed(6)),
      });
    } catch (err) {
      setErrorMsg(`No se pudo guardar: ${err.message || 'Revisá la consola o Supabase.'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={17} style={{ color: 'var(--brand)' }} />
            <h2 className="modal-title">
              {initialPoint ? 'Editar punto de publicidad' : 'Nuevo punto de publicidad'}
            </h2>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <form id="ad-point-form" onSubmit={handleSubmit} noValidate className="modal-body compact-modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Latitud <span className="required-star">*</span>
              </label>
              <input
                type="number"
                step="any"
                className={`form-input ${fieldErrors.lat ? 'input-error' : ''}`}
                value={form.lat}
                onChange={(e) => handleChange('lat', e.target.value)}
              />
              {fieldErrors.lat && <span className="field-error-text">{fieldErrors.lat}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">
                Longitud <span className="required-star">*</span>
              </label>
              <input
                type="number"
                step="any"
                className={`form-input ${fieldErrors.lng ? 'input-error' : ''}`}
                value={form.lng}
                onChange={(e) => handleChange('lng', e.target.value)}
              />
              {fieldErrors.lng && <span className="field-error-text">{fieldErrors.lng}</span>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              Título <span className="required-star">*</span>
            </label>
            <input
              className={`form-input ${fieldErrors.title ? 'input-error' : ''}`}
              placeholder="Ej: Cartel Av. Santa Fe y Pueyrredón"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
            />
            {fieldErrors.title && <span className="field-error-text">{fieldErrors.title}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Descripción</label>
            <AutoTextarea
              minRows={1}
              placeholder="Detalles de visibilidad, orientación, formato..."
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tipo de publicidad</label>
              <FilterDropdown
                variant="field"
                value={form.type}
                onChange={(val) => handleChange('type', val)}
                placeholder="Seleccionar tipo"
                options={AD_TYPES.map((t) => ({ value: t, label: t }))}
              />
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

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Estado físico del soporte</label>
              <FilterDropdown
                variant="field"
                value={form.physicalStatus || 'ok'}
                onChange={(val) => handleChange('physicalStatus', val)}
                placeholder="Seleccionar estado"
                options={PHYSICAL_STATUSES}
              />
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
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Fecha de inicio</label>
              <DatePickerField
                value={form.startDate}
                onChange={(val) => handleChange('startDate', val)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Fecha de vencimiento</label>
              <DatePickerField
                value={form.endDate}
                hasError={Boolean(fieldErrors.dates)}
                alignRight
                onChange={(val) => handleChange('endDate', val)}
              />
            </div>
          </div>
          {fieldErrors.dates && (
            <span className="field-error-text" style={{ marginTop: -6 }}>
              {fieldErrors.dates}
            </span>
          )}

          <div className="form-group">
            <label className="form-label">Imagen de la publicidad</label>
            <div className="image-preview-box">
              {form.imageUrl && (
                <div style={{ position: 'relative' }}>
                  <img src={form.imageUrl} alt="Vista previa" style={{ maxHeight: 110 }} />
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
                <label className="btn btn-secondary btn-pill" style={{ fontSize: 12, padding: '7px 14px' }}>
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
            <AutoTextarea
              minRows={1}
              placeholder="Ej: Contactar proveedor 10 días antes para renovar..."
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
            />
          </div>

          {errorMsg && <div className="field-error-text">{errorMsg}</div>}
        </form>

        <div className="modal-footer">
          <button
            type="submit"
            form="ad-point-form"
            className="btn btn-primary btn-pill"
            disabled={uploading || saving}
          >
            {saving ? (
              <>
                <Loader2 size={14} className="spin" /> Guardando...
              </>
            ) : initialPoint ? (
              'Guardar cambios'
            ) : (
              'Agregar punto'
            )}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-pill"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </button>
        </div>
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
