import {
  X,
  Pencil,
  Trash2,
  Image as ImageIcon,
  MapPin,
  Calendar,
  ExternalLink,
  Move,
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span className={`badge badge-${status}`}>{getStatusLabel(status)}</span>
          <span className="days-text" style={{ fontWeight: 600 }}>
            {getDaysRemainingText(point)}
          </span>
        </div>

        <h3 className="detail-title">{point.title}</h3>

        {point.address && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--text-muted)' }}>
            <MapPin size={14} />
            <span>{point.address}</span>
          </div>
        )}

        {canEdit && (
          <div className="drag-hint-pill">
            <Move size={12} /> Podés arrastrar el pin en el mapa para reubicarlo
          </div>
        )}

        {point.description && <p className="detail-description">{point.description}</p>}

        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-item-label">Tipo</div>
            <div className="detail-item-value">{point.type || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Proveedor</div>
            <div className="detail-item-value">{point.provider || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Campaña</div>
            <div className="detail-item-value">{point.campaign || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Inversión mensual</div>
            <div className="detail-item-value">{formatCurrency(point.monthlyCost)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Estado físico</div>
            <div className="detail-item-value">{getPhysicalStatusLabel(point.physicalStatus)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">
              <Calendar size={11} style={{ marginRight: 3, verticalAlign: -1 }} />
              Inicio
            </div>
            <div className="detail-item-value">{formatDate(point.startDate)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">
              <Calendar size={11} style={{ marginRight: 3, verticalAlign: -1 }} />
              Vencimiento
            </div>
            <div className="detail-item-value">{formatDate(point.endDate)}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ flex: 1, fontSize: 12, textDecoration: 'none', padding: '7px 10px' }}
          >
            <ExternalLink size={13} /> Google Maps
          </a>
          <a
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ flex: 1, fontSize: 12, textDecoration: 'none', padding: '7px 10px' }}
          >
            <ExternalLink size={13} /> Street View
          </a>
        </div>

        {point.notes && (
          <div className="detail-item" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
            <div className="detail-item-label" style={{ color: '#92400e' }}>
              Notas de seguimiento
            </div>
            <div className="detail-item-value" style={{ fontWeight: 500, color: '#78350f', marginTop: 3 }}>
              {point.notes}
            </div>
          </div>
        )}
      </div>

      {canEdit && (
        <div className="detail-actions">
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => onEdit(point)}>
            <Pencil size={14} /> Editar
          </button>
          <button
            className="btn btn-danger"
            onClick={() => onDelete(point)}
          >
            <Trash2 size={14} /> Eliminar
          </button>
        </div>
      )}
    </div>
  );
}
