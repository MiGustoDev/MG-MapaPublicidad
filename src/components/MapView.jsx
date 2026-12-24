import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MarkerClusterGroup } from 'leaflet.markercluster';
import { getPointStatus } from '../services/adPointsService';

const STATUS_COLORS = {
  activa: '#10b981',
  por_vencer: '#f59e0b',
  vencida: '#ef4444',
  planificada: '#3b82f6',
};

function createPinIcon(status, isSelected) {
  const color = STATUS_COLORS[status] || '#e11d48';
  return L.divIcon({
    className: 'custom-ad-pin',
    html: `<div class="pin-dot ${isSelected ? 'selected' : ''}" style="background:${color}"><div class="pin-inner"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
}

export function MapView({
  points,
  selectedPoint,
  flyTarget,
  fitTrigger,
  isAddingMode,
  canEdit = true,
  baseLayer = 'street',
  branches = [],
  showBranches = true,
  competitors = [],
  showCompetitors = true,
  showAds = true,
  branchRadius = 0,
  onSelectPoint,
  onMapClick,
  onSearchMarkerClick,
  onMovePoint,
  onBranchClick,
  onCompetitorClick,
  onFitAll,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const clusterLayerRef = useRef(null);
  const branchLayerRef = useRef(null);
  const competitorLayerRef = useRef(null);
  const markersMapRef = useRef(new Map());
  const searchMarkerRef = useRef(null);
  const pointsRef = useRef(points);
  const onSelectPointRef = useRef(onSelectPoint);
  const onMapClickRef = useRef(onMapClick);
  const onSearchMarkerClickRef = useRef(onSearchMarkerClick);
  const onMovePointRef = useRef(onMovePoint);
  const onBranchClickRef = useRef(onBranchClick);
  const onCompetitorClickRef = useRef(onCompetitorClick);
  const onFitAllRef = useRef(onFitAll);

  useEffect(() => {
    onCompetitorClickRef.current = onCompetitorClick;
  }, [onCompetitorClick]);

  useEffect(() => {
    onBranchClickRef.current = onBranchClick;
  }, [onBranchClick]);

  useEffect(() => {
    onFitAllRef.current = onFitAll;
  }, [onFitAll]);

  useEffect(() => {
    pointsRef.current = points;
  }, [points]);

  useEffect(() => {
    onSelectPointRef.current = onSelectPoint;
  }, [onSelectPoint]);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    onSearchMarkerClickRef.current = onSearchMarkerClick;
  }, [onSearchMarkerClick]);

  useEffect(() => {
    onMovePointRef.current = onMovePoint;
  }, [onMovePoint]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [-34.595, -58.415],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const FitControl = L.Control.extend({
      options: { position: 'bottomright' },
      onAdd() {
        const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control gmap-fit-control');
        const btn = L.DomUtil.create('a', '', container);
        btn.href = '#';
        btn.title = 'Ver todos los puntos';
        btn.setAttribute('aria-label', 'Ver todos los puntos');
        btn.innerHTML =
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/></svg>';
        L.DomEvent.disableClickPropagation(container);
        btn.onclick = (e) => {
          e.preventDefault();
          onFitAllRef.current?.();
        };
        return container;
      },
    });
    new FitControl().addTo(map);

    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    map.on('click', (e) => {
      onMapClickRef.current?.(e.latlng);
    });

    const branchLayer = L.layerGroup().addTo(map);
    branchLayerRef.current = branchLayer;

    const competitorLayer = L.layerGroup().addTo(map);
    competitorLayerRef.current = competitorLayer;

    const clusterGroup = new MarkerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 45,
      disableClusteringAtZoom: 16,
    });
    clusterGroup.addTo(map);

    clusterLayerRef.current = clusterGroup;
    mapRef.current = map;
    const markersMap = markersMapRef.current;

    return () => {
      markersMap.clear();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      branchLayerRef.current = null;
      clusterLayerRef.current = null;
    };
  }, []);

  // Switch between Street (OSM) and Satellite (Esri) base layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const nextUrl =
      baseLayer === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    const nextAttribution =
      baseLayer === 'satellite'
        ? 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
        : '&copy; OpenStreetMap contributors';

    tileLayerRef.current = L.tileLayer(nextUrl, {
      attribution: nextAttribution,
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [baseLayer]);

  // Render Mi Gusto branches and optional coverage radius
  useEffect(() => {
    const layer = branchLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showBranches || !branches.length) return;

    const logoUrl = `${import.meta.env.BASE_URL}logo-mi-gusto-circular.png`;
    const branchIcon = L.divIcon({
      className: 'custom-branch-pin',
      html: `<div class="branch-dot" style="border-radius:50%;overflow:hidden;background:#000;border:none;box-shadow:0 2px 8px rgba(0,0,0,0.35);width:32px;height:32px;display:flex;align-items:center;justify-content:center;padding:0;"><img src="${logoUrl}" alt="Mi Gusto" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    branches.forEach((b) => {
      if (branchRadius > 0) {
        L.circle([b.lat, b.lng], {
          radius: branchRadius,
          color: '#111827',
          weight: 1.5,
          dashArray: '5 5',
          fillColor: '#e11d48',
          fillOpacity: 0.07,
          interactive: false,
        }).addTo(layer);
      }

      const branchMarker = L.marker([b.lat, b.lng], { icon: branchIcon })
        .bindTooltip(`Local: ${b.name}${b.address ? ` · ${b.address}` : ''}`, {
          direction: 'top',
          offset: [0, -16],
        })
        .addTo(layer);

      branchMarker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onBranchClickRef.current?.(b);
      });
    });
  }, [branches, showBranches, branchRadius]);

  // Render competitor locations layer
  useEffect(() => {
    const layer = competitorLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showCompetitors || !competitors.length) return;

    competitors.forEach((c) => {
      const initials = (c.brand || 'C').trim().slice(0, 2).toUpperCase();
      const icon = L.divIcon({
        className: 'custom-competitor-pin',
        html: `<div style="border-radius:50%;background:#7c3aed;color:#fff;font-size:10px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 8px rgba(124,58,237,0.4);width:28px;height:28px;display:flex;align-items:center;justify-content:center;letter-spacing:-0.02em;">${initials}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([c.lat, c.lng], { icon })
        .bindTooltip(
          `Competencia: ${c.brand}${c.name ? ` · ${c.name}` : ''}${c.address ? ` · ${c.address}` : ''}`,
          { direction: 'top', offset: [0, -14] }
        )
        .addTo(layer);

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onCompetitorClickRef.current?.(c);
      });
    });
  }, [competitors, showCompetitors]);

  // Incrementally sync clustered markers whenever points, selection, or permissions change
  useEffect(() => {
    const clusterGroup = clusterLayerRef.current;
    if (!clusterGroup) return;

    const markersMap = markersMapRef.current;

    if (!showAds) {
      clusterGroup.clearLayers();
      markersMap.clear();
      return;
    }

    const visiblePoints = points;
    const nextIds = new Set(visiblePoints.map((p) => p.id));

    for (const [id, entry] of markersMap.entries()) {
      if (!nextIds.has(id)) {
        clusterGroup.removeLayer(entry.marker);
        markersMap.delete(id);
      }
    }

    visiblePoints.forEach((point) => {
      const status = getPointStatus(point);
      const isSelected = selectedPoint?.id === point.id;
      const isDraggable = canEdit && isSelected;
      const existing = markersMap.get(point.id);

      if (!existing) {
        const marker = L.marker([point.lat, point.lng], {
          icon: createPinIcon(status, isSelected),
          draggable: isDraggable,
        });

        const entry = {
          marker,
          point,
          status,
          isSelected,
          isDraggable,
          lat: point.lat,
          lng: point.lng,
          title: point.title,
        };

        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectPointRef.current?.(entry.point);
        });

        marker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          onMovePointRef.current?.(point.id, {
            lat: Number(pos.lat.toFixed(6)),
            lng: Number(pos.lng.toFixed(6)),
          });
        });

        marker.bindTooltip(
          isDraggable ? `${point.title} (arrastrá para mover)` : point.title,
          { direction: 'top', offset: [0, -28] }
        );

        clusterGroup.addLayer(marker);
        markersMap.set(point.id, entry);
        return;
      }

      existing.point = point;

      if (existing.lat !== point.lat || existing.lng !== point.lng) {
        existing.marker.setLatLng([point.lat, point.lng]);
        existing.lat = point.lat;
        existing.lng = point.lng;
      }

      if (existing.status !== status || existing.isSelected !== isSelected) {
        existing.marker.setIcon(createPinIcon(status, isSelected));
        existing.status = status;
        existing.isSelected = isSelected;
      }

      if (existing.isDraggable !== isDraggable) {
        if (existing.marker.dragging) {
          if (isDraggable) existing.marker.dragging.enable();
          else existing.marker.dragging.disable();
        }
        existing.isDraggable = isDraggable;
        existing.marker.setTooltipContent(
          isDraggable ? `${point.title} (arrastrá para mover)` : point.title
        );
        existing.title = point.title;
      } else if (existing.title !== point.title) {
        existing.marker.setTooltipContent(
          isDraggable ? `${point.title} (arrastrá para mover)` : point.title
        );
        existing.title = point.title;
      }
    });
  }, [points, selectedPoint, canEdit, showAds]);

  // Center map smoothly when selecting a point from the list
  useEffect(() => {
    if (!mapRef.current || !selectedPoint) return;
    mapRef.current.panTo([selectedPoint.lat, selectedPoint.lng], {
      animate: true,
      duration: 0.4,
    });
  }, [selectedPoint]);

  // Fly to geocoded address search result and show a red dot marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (searchMarkerRef.current) {
      map.removeLayer(searchMarkerRef.current);
      searchMarkerRef.current = null;
    }

    if (!flyTarget) return;

    const marker = L.circleMarker([flyTarget.lat, flyTarget.lng], {
      radius: 9,
      color: '#ffffff',
      weight: 3,
      fillColor: '#ef4444',
      fillOpacity: 1,
    })
      .addTo(map)
      .bindTooltip(
        canEdit
          ? `${flyTarget.label || 'Ubicación buscada'} (clic para crear punto)`
          : flyTarget.label || 'Ubicación buscada',
        {
          direction: 'top',
          offset: [0, -10],
          permanent: false,
        }
      );

    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      onSearchMarkerClickRef.current?.(flyTarget);
    });

    searchMarkerRef.current = marker;

    map.flyTo([flyTarget.lat, flyTarget.lng], 16, {
      duration: 0.8,
    });
  }, [flyTarget, canEdit]);

  // Fit map bounds to show all visible points when triggered
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fitTrigger) return;
    const currentPoints = pointsRef.current;
    if (currentPoints.length === 0) {
      map.flyTo([-34.595, -58.415], 12, { duration: 0.6 });
      return;
    }
    const bounds = L.latLngBounds(currentPoints.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15, animate: true });
  }, [fitTrigger]);

  return (
    <div
      ref={containerRef}
      className={[
        isAddingMode ? 'map-adding-cursor' : '',
        baseLayer === 'street' ? 'map-editorial-street' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ height: '100%', width: '100%' }}
    />
  );
}
