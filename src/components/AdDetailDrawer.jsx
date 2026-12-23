import {
  X,
  Pencil,
  Trash2,
  Image as ImageIcon,
  MapPin,
  Calendar,
  ExternalLink,
  Move,
  Tag,
  Building2,
  Megaphone,
  DollarSign,
  ShieldCheck,
  StickyNote,
} from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  getDaysRemainingText,
  getPhysicalStatusLabel,
  getPointStatus,
  getStatusLabel,
} from '../services/adPointsService';

export function AdDetailDrawer({ point, canEdit = true, onClose, onEdit, onDelete }) {
  if (!point) return null;

  const status = getPointStatus(point);
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${point.lat},${point.lng}`;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${point.lat},${point.lng}`;

  return (
    <div className="detail-drawer">
      <div className="detail-cover">
        {point.imageUrl ? (
          <img src={point.imageUrl} alt={point.title} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <ImageIcon size={32} />
            <span style={{ fontSize: 12 }}>Sin imagen cargada</span>
          </div>
        )}
        <button className="detail-close" onClick={onClose} aria-label="Cerrar detalle">
          <X size={16} />
        </button>
      </div>

      <div className="detail-body">
        <div className="detail-header-block">
          <h3 className="detail-title">{point.title}</h3>
          <div className="detail-status-line">
            <span className={`status-text status-text-${status}`}>{getStatusLabel(status)}</span>
            <span className="status-sep">·</span>
            <span className="days-text">{getDaysRemainingText(point)}</span>
          </div>
          {point.description && <p className="detail-description">{point.description}</p>}
        </div>

        <div className="detail-quick-actions">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="detail-action-pill"
          >
            <ExternalLink size={13} /> Maps
          </a>
          <a
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="detail-action-pill"
          >
            <ExternalLink size={13} /> Street View
          </a>
          {canEdit && (
            <>
              <button
                type="button"
                className="detail-action-pill"
                onClick={() => onEdit(point)}
              >
                <Pencil size={13} /> Editar
              </button>
              <button
                type="button"
                className="detail-action-pill danger"
                onClick={() => onDelete(point)}
              >
                <Trash2 size={13} /> Eliminar
              </button>
            </>
          )}
        </div>

        <div className="detail-rows">
          {point.address && (
            <div className="detail-row">
              <MapPin size={15} className="detail-row-icon" />
              <span className="detail-row-text">{point.address}</span>
            </div>
          )}
          <div className="detail-row">
            <Tag size={15} className="detail-row-icon" />
            <span className="detail-row-text">{point.type || 'Sin tipo'}</span>
          </div>
          <div className="detail-row">
            <Building2 size={15} className="detail-row-icon" />
            <span className="detail-row-text">
              Proveedor: <strong>{point.provider || '—'}</strong>
            </span>
          </div>
          {point.campaign && (
            <div className="detail-row">
              <Megaphone size={15} className="detail-row-icon" />
              <span className="detail-row-text">
                Campaña: <strong>{point.campaign}</strong>
              </span>
            </div>
          )}
          {point.monthlyCost !== '' && point.monthlyCost !== null && point.monthlyCost !== undefined && (
            <div className="detail-row">
              <DollarSign size={15} className="detail-row-icon" />
              <span className="detail-row-text">
                Inversión: <strong>{formatCurrency(point.monthlyCost)} / mes</strong>
              </span>
            </div>
          )}
          <div className="detail-row">
            <ShieldCheck size={15} className="detail-row-icon" />
            <span className="detail-row-text">
              Soporte: <strong>{getPhysicalStatusLabel(point.physicalStatus)}</strong>
            </span>
          </div>
          <div className="detail-row">
            <Calendar size={15} className="detail-row-icon" />
            <span className="detail-row-text">
              Vigencia: {formatDate(point.startDate)} → {formatDate(point.endDate)}
            </span>
          </div>
          {point.notes && (
            <div className="detail-row">
              <StickyNote size={15} className="detail-row-icon" />
              <span className="detail-row-text">{point.notes}</span>
            </div>
          )}
          {canEdit && (
            <div className="detail-row" style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>
              <Move size={14} className="detail-row-icon" />
              <span>Podés arrastrar el pin en el mapa para reubicarlo</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
