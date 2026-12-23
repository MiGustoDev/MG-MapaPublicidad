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
  onSelectPoint,
  onMapClick,
  onSearchMarkerClick,
  onMovePoint,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const clusterLayerRef = useRef(null);
  const markersMapRef = useRef(new Map());
  const searchMarkerRef = useRef(null);
  const pointsRef = useRef(points);
  const onSelectPointRef = useRef(onSelectPoint);
  const onMapClickRef = useRef(onMapClick);
  const onSearchMarkerClickRef = useRef(onSearchMarkerClick);
  const onMovePointRef = useRef(onMovePoint);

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
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e) => {
      onMapClickRef.current?.(e.latlng);
    });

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
      clusterLayerRef.current = null;
    };
  }, []);

  // Incrementally sync clustered markers whenever points, selection, or permissions change
  useEffect(() => {
    const clusterGroup = clusterLayerRef.current;
    if (!clusterGroup) return;

    const markersMap = markersMapRef.current;
    const nextIds = new Set(points.map((p) => p.id));

    for (const [id, entry] of markersMap.entries()) {
      if (!nextIds.has(id)) {
        clusterGroup.removeLayer(entry.marker);
        markersMap.delete(id);
      }
    }

    points.forEach((point) => {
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
  }, [points, selectedPoint, canEdit]);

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
      className={isAddingMode ? 'map-adding-cursor' : ''}
      style={{ height: '100%', width: '100%' }}
    />
  );
}
