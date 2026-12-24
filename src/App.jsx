import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Image as ImageIcon,
  Menu,
  X,
  Download,
  FileSpreadsheet,
  FileText,
  MapPin,
  LogIn,
  LogOut,
  Loader2,
  AlertCircle,
  HardDrive,
  Layers,
  Store,
  Swords,
  ChevronUp,
  Share2,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import {
  AD_TYPES,
  adPointsService,
  exportPointsToCsv,
  exportPointsToPdf,
  formatCurrency,
  getDaysRemainingText,
  getPointStatus,
  getStatusLabel,
} from './services/adPointsService';
import { authService } from './services/authService';
import { branchesService } from './services/branchesService';
import { competitorsService } from './services/competitorsService';
import { MapView } from './components/MapView';
import { AdPointModal } from './components/AdPointModal';
import { AdDetailDrawer } from './components/AdDetailDrawer';
import { AddressSearch } from './components/AddressSearch';
import { LoginModal } from './components/LoginModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CompetitorsModal } from './components/CompetitorsModal';
import { BranchesModal } from './components/BranchesModal';
import { FilterDropdown } from './components/FilterDropdown';

export default function App() {
  const [points, setPoints] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [providerFilter, setProviderFilter] = useState('todos');
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPoint, setEditingPoint] = useState(null);
  const [pendingCoords, setPendingCoords] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [session, setSession] = useState(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loadingPoints, setLoadingPoints] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [baseLayer, setBaseLayer] = useState('street');
  const [branches, setBranches] = useState([]);
  const [showBranches, setShowBranches] = useState(true);
  const [radiusMenuOpen, setRadiusMenuOpen] = useState(false);
  const [competitors, setCompetitors] = useState([]);
  const [showCompetitors, setShowCompetitors] = useState(true);
  const [competitorsModalOpen, setCompetitorsModalOpen] = useState(false);
  const [showAds, setShowAds] = useState(true);
  const [branchRadius, setBranchRadius] = useState(0);
  const [branchesModalOpen, setBranchesModalOpen] = useState(false);

  const exportMenuRef = useRef(null);
  const toastTimerRef = useRef(null);

  const isCloud = adPointsService.isCloudEnabled();
  const isReadOnlyParam =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('view') === 'readonly';
  const canEdit = !isReadOnlyParam && (!isCloud || Boolean(session));

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (exportMenuOpen) {
        setExportMenuOpen(false);
      } else if (deleteTarget) {
        setDeleteTarget(null);
      } else if (branchesModalOpen) {
        setBranchesModalOpen(false);
      } else if (loginModalOpen) {
        setLoginModalOpen(false);
      } else if (modalOpen) {
        setModalOpen(false);
        setEditingPoint(null);
      } else if (isAddingMode) {
        setIsAddingMode(false);
      } else if (selectedPoint) {
        setSelectedPoint(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen, deleteTarget, branchesModalOpen, loginModalOpen, modalOpen, isAddingMode, selectedPoint]);

  useEffect(() => {
    branchesService.getAll().then(setBranches).catch(() => {});
    competitorsService.getAll().then(setCompetitors).catch(() => {});
  }, []);

  const loadPoints = useCallback(async () => {
    setLoadingPoints(true);
    setErrorBanner('');
    try {
      const data = await adPointsService.getAll();
      setPoints(data);
    } catch (err) {
      console.error('Error cargando puntos:', err);
      setErrorBanner('No se pudieron cargar los puntos. Revisá tu conexión o Supabase.');
    } finally {
      setLoadingPoints(false);
    }
  }, []);

  useEffect(() => {
    if (!isCloud) return undefined;
    authService.getSession().then(setSession).catch((err) => {
      console.error('Error verificando sesión:', err);
    });
    return authService.onAuthStateChange((nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setIsAddingMode(false);
        setModalOpen(false);
        setEditingPoint(null);
      }
    });
  }, [isCloud]);

  useEffect(() => {
    let active = true;
    branchesService.getAll().then((data) => {
      if (active) setBranches(data);
    });
    adPointsService
      .getAll()
      .then((data) => {
        if (active) {
          setPoints(data);
          setErrorBanner('');
        }
      })
      .catch((err) => {
        console.error('Error cargando puntos:', err);
        if (active) {
          setErrorBanner('No se pudieron cargar los puntos. Revisá tu conexión o Supabase.');
        }
      })
      .finally(() => {
        if (active) setLoadingPoints(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const providers = useMemo(() => {
    const set = new Set();
    points.forEach((p) => {
      if (p.provider && p.provider.trim()) set.add(p.provider.trim());
    });
    return Array.from(set).sort();
  }, [points]);

  const stats = useMemo(() => {
    const counts = { total: points.length, activa: 0, por_vencer: 0, vencida: 0, planificada: 0 };
    points.forEach((p) => {
      counts[getPointStatus(p)] += 1;
    });
    return counts;
  }, [points]);

  const filteredPoints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return points.filter((p) => {
      const status = getPointStatus(p);
      if (statusFilter !== 'todos' && status !== statusFilter) return false;
      if (typeFilter !== 'todos' && p.type !== typeFilter) return false;
      if (providerFilter !== 'todos' && (p.provider || '').trim() !== providerFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.address || '').toLowerCase().includes(q) ||
        (p.provider || '').toLowerCase().includes(q) ||
        (p.campaign || '').toLowerCase().includes(q) ||
        (p.type || '').toLowerCase().includes(q)
      );
    });
  }, [points, search, statusFilter, typeFilter, providerFilter]);

  const totalMonthlyInvestment = useMemo(() => {
    return filteredPoints.reduce((acc, p) => {
      const val = Number(p.monthlyCost);
      return Number.isFinite(val) && val > 0 ? acc + val : acc;
    }, 0);
  }, [filteredPoints]);

  const handleMapClick = (latlng) => {
    if (!canEdit || !isAddingMode) return;
    setPendingCoords(latlng);
    setEditingPoint(null);
    setIsAddingMode(false);
    setModalOpen(true);
  };

  const handleSearchMarkerClick = (loc) => {
    if (!canEdit) return;
    setPendingCoords({
      lat: loc.lat,
      lng: loc.lng,
      address: loc.label === 'Mi ubicación actual' ? '' : loc.label,
    });
    setEditingPoint(null);
    setIsAddingMode(false);
    setModalOpen(true);
  };

  const handleSavePoint = async (formData) => {
    if (!canEdit) return;
    if (editingPoint) {
      const updated = await adPointsService.update(editingPoint.id, formData);
      setPoints((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setSelectedPoint(updated);
      showToast('Punto actualizado correctamente.', 'success');
    } else {
      const created = await adPointsService.create(formData);
      setPoints((prev) => [created, ...prev]);
      setSelectedPoint(created);
      showToast('Punto agregado al mapa.', 'success');
    }
    setModalOpen(false);
    setEditingPoint(null);
    setPendingCoords(null);
  };

  const handleMovePoint = async (id, coords) => {
    if (!canEdit) return;
    const previousPoints = points;
    const previousSelected = selectedPoint;
    setErrorBanner('');

    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, ...coords } : p)));
    if (selectedPoint?.id === id) {
      setSelectedPoint((prev) => (prev ? { ...prev, ...coords } : prev));
    }

    try {
      const updated = await adPointsService.update(id, coords);
      setPoints((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setSelectedPoint(updated);
      showToast('Ubicación actualizada.', 'success');
    } catch (err) {
      console.error('Error moviendo punto:', err);
      setPoints(previousPoints);
      setSelectedPoint(previousSelected);
      showToast('No se pudo actualizar la ubicación del punto.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!canEdit || !deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    setErrorBanner('');
    try {
      await adPointsService.remove(targetId);
      setPoints((prev) => prev.filter((p) => p.id !== targetId));
      if (selectedPoint?.id === targetId) setSelectedPoint(null);
      showToast('Punto eliminado.', 'success');
    } catch (err) {
      console.error('Error eliminando punto:', err);
      showToast('No se pudo eliminar el punto. Verificá tu sesión o conexión.', 'error');
    }
  };

  const handleEditPoint = (point) => {
    if (!canEdit) return;
    setEditingPoint(point);
    setPendingCoords({ lat: point.lat, lng: point.lng });
    setModalOpen(true);
  };

  const handleAddBranch = async (branchData) => {
    const created = await branchesService.create(branchData);
    setBranches((prev) => [...prev, created]);
    showToast('Local agregado al mapa.', 'success');
  };

  const handleDeleteBranch = async (id) => {
    try {
      await branchesService.remove(id);
      setBranches((prev) => prev.filter((b) => b.id !== id));
      showToast('Local eliminado.', 'success');
    } catch (err) {
      console.error('Error eliminando local:', err);
      showToast('No se pudo eliminar el local.', 'error');
    }
  };

  const handleCopyReadOnlyLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('view', 'readonly');
    try {
      await navigator.clipboard.writeText(url.toString());
      showToast('Link de solo lectura copiado al portapapeles.', 'success');
    } catch {
      showToast('No se pudo copiar el link.', 'error');
    }
  };

  return (
    <div className="app-shell">
      {/* Floating Sidebar (Google Maps style) */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-group">
            <img
              src={`${import.meta.env.BASE_URL}logo-mi-gusto-negro.png`}
              alt="Mi Gusto"
              className="brand-logo"
            />
            <div>
              <div className="brand-subtitle" style={{ fontWeight: 700, color: '#141416' }}>
                Mapa publicitario
              </div>
            </div>
          </div>

          <div
            ref={exportMenuRef}
            style={{ display: 'flex', alignItems: 'center', gap: 2, position: 'relative' }}
          >
            <button
              className="btn-icon"
              title="Descargar o compartir"
              onClick={() => setExportMenuOpen((prev) => !prev)}
            >
              <Download size={16} />
            </button>
            {exportMenuOpen && (
              <div className="export-menu">
                <button
                  type="button"
                  className="export-menu-item"
                  onClick={() => {
                    exportPointsToCsv(filteredPoints);
                    setExportMenuOpen(false);
                  }}
                >
                  <FileSpreadsheet size={14} style={{ color: '#059669' }} />
                  Descargar Excel (.csv)
                </button>
                <button
                  type="button"
                  className="export-menu-item"
                  onClick={() => {
                    const opened = exportPointsToPdf(filteredPoints);
                    if (!opened) {
                      showToast(
                        'El navegador bloqueó la ventana de impresión. Permití los popups.',
                        'error'
                      );
                    }
                    setExportMenuOpen(false);
                  }}
                >
                  <FileText size={14} style={{ color: '#dc2626' }} />
                  Descargar PDF (.pdf)
                </button>
                <button
                  type="button"
                  className="export-menu-item"
                  onClick={() => {
                    handleCopyReadOnlyLink();
                    setExportMenuOpen(false);
                  }}
                >
                  <Share2 size={14} style={{ color: '#2563eb' }} />
                  Copiar link solo lectura
                </button>
              </div>
            )}
            {isCloud &&
              (session ? (
                <button
                  className="btn-icon"
                  title={`Cerrar sesión (${session.user?.email || 'Equipo'})`}
                  onClick={() => authService.signOut()}
                >
                  <LogOut size={16} />
                </button>
              ) : (
                <button
                  className="btn-icon"
                  title="Iniciar sesión para editar"
                  onClick={() => setLoginModalOpen(true)}
                >
                  <LogIn size={16} />
                </button>
              ))}
            <button
              className="btn-icon desktop-collapse-btn"
              title="Ocultar panel lateral"
              onClick={() => setSidebarCollapsed(true)}
            >
              <PanelLeftClose size={16} />
            </button>
            <button
              className="btn-icon mobile-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Cerrar panel"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="status-tabs-row">
          {[
            { key: 'todos', label: 'Todos', count: stats.total },
            { key: 'activa', label: 'Activas', count: stats.activa },
            { key: 'por_vencer', label: 'Por vencer', count: stats.por_vencer },
            { key: 'vencida', label: 'Vencidas', count: stats.vencida },
            { key: 'planificada', label: 'Planif.', count: stats.planificada },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`status-tab ${statusFilter === tab.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="status-tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="controls">
          <div className="search-box">
            <Search size={15} />
            <input
              className="search-input"
              placeholder="Filtrar lista por título, dirección o proveedor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-row">
            <FilterDropdown
              value={typeFilter}
              onChange={setTypeFilter}
              placeholder="Todos los tipos"
              options={[
                { value: 'todos', label: 'Todos los tipos' },
                ...AD_TYPES.map((t) => ({ value: t, label: t })),
              ]}
            />

            <FilterDropdown
              value={providerFilter}
              onChange={setProviderFilter}
              placeholder="Todos los proveedores"
              options={[
                { value: 'todos', label: 'Todos los proveedores' },
                ...providers.map((p) => ({ value: p, label: p })),
              ]}
            />
          </div>

          {totalMonthlyInvestment > 0 && (
            <div className="investment-summary-pill">
              <span>Inversión mensual visible:</span>
              <strong>{formatCurrency(totalMonthlyInvestment)}</strong>
            </div>
          )}
        </div>

        <div className="point-list">
          {errorBanner && (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                {errorBanner}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 8px', fontSize: 11 }}
                onClick={loadPoints}
              >
                Reintentar
              </button>
            </div>
          )}

          {loadingPoints ? (
            <div className="empty-state">
              <Loader2 size={24} className="spin" style={{ color: 'var(--brand)' }} />
              <div className="empty-text">Cargando puntos de publicidad...</div>
            </div>
          ) : filteredPoints.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <MapPin size={24} />
              </div>
              <div className="empty-title">No hay puntos cargados</div>
              <div className="empty-text">
                Hacé clic en cualquier lugar del mapa o buscá una dirección para sumar tu primera publicidad.
              </div>
            </div>
          ) : (
            filteredPoints.map((point) => {
              const status = getPointStatus(point);
              return (
                <button
                  type="button"
                  key={point.id}
                  className={`point-card ${selectedPoint?.id === point.id ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedPoint(point);
                    setSidebarOpen(false);
                  }}
                >
                  <div className="point-info">
                    <div className="point-title">{point.title}</div>
                    <div className="point-meta">
                      {point.address || point.type || 'Sin dirección'}
                    </div>
                    <div className="point-status-line">
                      <span className={`status-text status-text-${status}`}>
                        {getStatusLabel(status)}
                      </span>
                      <span className="status-sep">·</span>
                      <span className="days-text">{getDaysRemainingText(point)}</span>
                    </div>
                  </div>
                  <div className="point-thumb">
                    {point.imageUrl ? (
                      <img src={point.imageUrl} alt={point.title} />
                    ) : (
                      <ImageIcon size={20} />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="sidebar-footer-status">
          {isCloud ? (
            <>
              <span>Mi Gusto · Marketing OOH</span>
              <span style={{ opacity: 0.7 }}>v1.0</span>
            </>
          ) : (
            <>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <HardDrive size={12} style={{ color: '#d97706' }} />
                Modo local (demo)
              </span>
              <span style={{ opacity: 0.7 }}>v1.0</span>
            </>
          )}
        </div>
      </aside>

      {/* Main Map (Full-bleed) */}
      <main className="map-wrapper">
        {sidebarCollapsed && (
          <button
            type="button"
            className="sidebar-expand-btn"
            title="Mostrar panel lateral"
            aria-label="Mostrar panel lateral"
            onClick={() => setSidebarCollapsed(false)}
          >
            <PanelLeftOpen size={18} />
          </button>
        )}

        <button className="mobile-toggle" onClick={() => setSidebarOpen(true)}>
          <Menu size={16} /> Lista
        </button>

        <AddressSearch
          onSelectLocation={(loc) => setFlyTarget(loc)}
          onNotify={showToast}
        />

        {isAddingMode && (
          <div className="map-adding-banner">
            <MapPin size={14} />
            Hacé clic en el mapa para ubicar el nuevo punto · Esc para cancelar
          </div>
        )}

        <MapView
          points={filteredPoints}
          selectedPoint={selectedPoint}
          flyTarget={flyTarget}
          fitTrigger={fitTrigger}
          isAddingMode={isAddingMode}
          canEdit={canEdit}
          baseLayer={baseLayer}
          branches={branches}
          showBranches={showBranches}
          competitors={competitors}
          showCompetitors={showCompetitors}
          showAds={showAds}
          branchRadius={branchRadius}
          onSelectPoint={setSelectedPoint}
          onMapClick={handleMapClick}
          onSearchMarkerClick={handleSearchMarkerClick}
          onMovePoint={handleMovePoint}
          onCompetitorClick={(comp) => {
            const label = comp.address
              ? `${comp.brand} - ${comp.address}`
              : `${comp.brand}${comp.name ? ` - ${comp.name}` : ''}`;
            if (navigator.clipboard?.writeText) {
              navigator.clipboard.writeText(comp.address || comp.brand).then(
                () => showToast(`Dirección copiada: ${label}`, 'success'),
                () => showToast(`Competencia: ${label}`, 'info')
              );
            } else {
              showToast(`Competencia: ${label}`, 'info');
            }
          }}
          onBranchClick={(branch) => {
            const textToCopy = branch.address
              ? `${branch.name} - ${branch.address}`
              : branch.name;
            if (navigator.clipboard?.writeText) {
              navigator.clipboard.writeText(branch.address || branch.name).then(
                () => showToast(`Dirección copiada: ${textToCopy}`, 'success'),
                () => showToast(`Local: ${textToCopy}`, 'info')
              );
            } else {
              showToast(`Local: ${textToCopy}`, 'info');
            }
          }}
          onFitAll={() => {
            setSelectedPoint(null);
            setFitTrigger((n) => n + 1);
          }}
        />

        <div className="map-ooh-toolbar">
          <button
            type="button"
            className={`gmap-layer-card ${baseLayer === 'satellite' ? 'is-satellite' : 'is-street'}`}
            onClick={() => setBaseLayer((prev) => (prev === 'street' ? 'satellite' : 'street'))}
            title={baseLayer === 'street' ? 'Cambiar a vista Satélite' : 'Cambiar a vista Calles'}
          >
            <span className="gmap-layer-badge">
              <Layers size={11} />
              {baseLayer === 'street' ? 'Satélite' : 'Calles'}
            </span>
          </button>

          <div className="ooh-branches-group">
            <button
              type="button"
              className={`ooh-chip ${showAds ? 'active' : ''}`}
              onClick={() => setShowAds((prev) => !prev)}
              title="Mostrar u ocultar puntos de publicidad"
            >
              <MapPin size={13} />
              Publicidades
            </button>
          </div>

          <div
            style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}
            onMouseEnter={() => setRadiusMenuOpen(true)}
            onMouseLeave={() => setRadiusMenuOpen(false)}
          >
            {showBranches && branches.length > 0 && radiusMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '100%',
                  left: 0,
                  paddingBottom: 6,
                  zIndex: 10,
                }}
              >
                <select
                  className="ooh-radius-select"
                  value={branchRadius}
                  onChange={(e) => setBranchRadius(Number(e.target.value))}
                  title="Radio de cobertura alrededor de cada local"
                  style={{
                    fontSize: 11,
                    padding: '3px 8px',
                    height: 26,
                    minHeight: 26,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(6px)',
                    border: '1px solid rgba(203, 213, 225, 0.9)',
                    color: '#334155',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)',
                    borderRadius: 999,
                  }}
                >
                  <option value={0}>Sin radio</option>
                  <option value={500}>Radio 500m</option>
                  <option value={1000}>Radio 1 km</option>
                  <option value={2000}>Radio 2 km</option>
                </select>
              </div>
            )}
            <div className="ooh-branches-group">
              <button
                type="button"
                className={`ooh-chip ${showBranches ? 'active' : ''}`}
                onClick={() => setShowBranches((prev) => !prev)}
                title="Mostrar u ocultar locales Mi Gusto"
              >
                <Store size={13} />
                Locales
                <ChevronUp size={12} style={{ opacity: 0.65, marginLeft: -1 }} />
              </button>
              {canEdit && (
                <button
                  type="button"
                  className="ooh-chip-add"
                  onClick={() => setBranchesModalOpen(true)}
                  title="Gestionar sucursales de Mi Gusto"
                  aria-label="Gestionar sucursales de Mi Gusto"
                >
                  <Plus size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="ooh-branches-group" style={{ opacity: 0.72 }}>
            <button
              type="button"
              className="ooh-chip"
              disabled
              title="Capa de competencia próximamente disponible"
              style={{ gap: 6, cursor: 'not-allowed' }}
            >
              <Swords size={13} />
              Competencia
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  background: '#ede9fe',
                  color: '#6d28d9',
                  padding: '1px 5px',
                  borderRadius: 999,
                  lineHeight: 1.4,
                }}
              >
                Próximamente
              </span>
            </button>
          </div>
        </div>

        <AdDetailDrawer
          point={selectedPoint}
          canEdit={canEdit}
          onClose={() => setSelectedPoint(null)}
          onEdit={handleEditPoint}
          onDelete={(pointToDelete) => setDeleteTarget(pointToDelete)}
        />

        {toast && (
          <div className={`toast-pill toast-${toast.type}`} role="status">
            {toast.message}
          </div>
        )}

        {canEdit && (
          <button
            className={`map-fab ${isAddingMode ? 'cancel' : ''}`}
            onClick={() => setIsAddingMode((prev) => !prev)}
          >
            {isAddingMode ? (
              <>
                <X size={17} /> Cancelar
              </>
            ) : (
              <>
                <Plus size={18} /> Nuevo punto
              </>
            )}
          </button>
        )}
      </main>

      <AdPointModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingPoint(null);
        }}
        onSave={handleSavePoint}
        initialPoint={editingPoint}
        initialCoords={pendingCoords}
      />

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLogin={authService.signIn}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Eliminar punto"
        message={
          deleteTarget
            ? `¿Seguro que querés eliminar "${deleteTarget.title}"? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Sí, eliminar"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <BranchesModal
        isOpen={branchesModalOpen}
        onClose={() => setBranchesModalOpen(false)}
        branches={branches}
        canEdit={canEdit}
        onAddBranch={handleAddBranch}
        onDeleteBranch={handleDeleteBranch}
      />

      <CompetitorsModal
        isOpen={competitorsModalOpen}
        onClose={() => setCompetitorsModalOpen(false)}
        competitors={competitors}
        canEdit={canEdit}
        onAddCompetitor={async (data) => {
          const created = await competitorsService.create(data);
          setCompetitors((prev) => [...prev, created]);
          showToast(`Competencia agregada: ${created.brand}`, 'success');
        }}
        onDeleteCompetitor={async (id) => {
          await competitorsService.remove(id);
          setCompetitors((prev) => prev.filter((c) => c.id !== id));
          showToast('Local de competencia eliminado.', 'info');
        }}
      />
    </div>
  );
}
