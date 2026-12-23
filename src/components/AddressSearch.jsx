import { useEffect, useRef, useState } from 'react';
import { Search, Loader2, MapPin, LocateFixed } from 'lucide-react';

function formatPhotonLabel(feature) {
  const p = feature.properties || {};
  const parts = [];
  const main = [p.name, p.street, p.housenumber].filter(Boolean).join(' ');
  if (main) parts.push(main);
  if (p.district && p.district !== p.city) parts.push(p.district);
  if (p.city) parts.push(p.city);
  if (p.state && p.state !== p.city) parts.push(p.state);
  if (p.postcode) parts.push(p.postcode);
  if (p.country) parts.push(p.country);
  return parts.join(', ');
}

export function AddressSearch({ onSelectLocation, onNotify }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [open, setOpen] = useState(false);
  const skipNextFetchRef = useRef(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      onNotify?.('Tu navegador no soporta geolocalización.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setOpen(false);
        onSelectLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Mi ubicación actual',
        });
      },
      () => {
        setLocating(false);
        onNotify?.('No se pudo obtener tu ubicación. Verificá los permisos del navegador.', 'error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const runSearch = async (rawQuery, signal) => {
    const q = rawQuery.trim();
    if (q.length < 3) {
      setResults([]);
      setOpen(false);
      return;
    }

    setLoading(true);
    try {
      // Photon (Komoot) autocomplete biased to Buenos Aires for instant, richer results
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lat=-34.6037&lon=-58.3816`;
      const res = await fetch(url, { signal });
      const data = await res.json();
      const features = Array.isArray(data.features) ? data.features : [];
      let mapped = features.map((f, idx) => ({
        id: f.properties?.osm_id || `${idx}-${f.geometry?.coordinates?.join(',')}`,
        lat: f.geometry.coordinates[1],
        lng: f.geometry.coordinates[0],
        label: formatPhotonLabel(f) || q,
      }));

      // Fallback to Nominatim if Photon returned fewer than 4 results (better for POIs/businesses)
      if (mapped.length < 4) {
        try {
          const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=ar&q=${encodeURIComponent(q)}`;
          const nomRes = await fetch(nomUrl, {
            signal,
            headers: { 'Accept-Language': 'es' },
          });
          const nomData = await nomRes.json();
          if (Array.isArray(nomData)) {
            const extra = nomData.map((item) => ({
              id: `nom-${item.place_id}`,
              lat: parseFloat(item.lat),
              lng: parseFloat(item.lon),
              label: item.display_name,
            }));
            const seen = new Set(mapped.map((m) => `${m.lat.toFixed(4)},${m.lng.toFixed(4)}`));
            extra.forEach((item) => {
              const key = `${item.lat.toFixed(4)},${item.lng.toFixed(4)}`;
              if (!seen.has(key)) {
                seen.add(key);
                mapped.push(item);
              }
            });
          }
        } catch {
          // ignore fallback errors
        }
      }

      setResults(mapped);
      setOpen(true);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setResults([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    const q = query.trim();
    if (q.length < 3) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      runSearch(q, controller.signal);
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleQueryChange = (e) => {
    const next = e.target.value;
    setQuery(next);
    if (next.trim().length < 3) {
      setResults([]);
      setOpen(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch(query);
  };

  const handlePick = (item) => {
    skipNextFetchRef.current = true;
    onSelectLocation({
      lat: item.lat,
      lng: item.lng,
      label: item.label,
    });
    setOpen(false);
    setQuery(item.label.split(',').slice(0, 2).join(', '));
  };

  return (
    <div className="geocoder-box" ref={containerRef}>
      <form onSubmit={handleSubmit} className="geocoder-form">
        <Search size={14} className="geocoder-icon" />
        <input
          className="geocoder-input"
          placeholder="Buscar dirección en el mapa..."
          value={query}
          onChange={handleQueryChange}
          onFocus={() => {
            if (results.length > 0) setOpen(true);
          }}
        />
        <button
          type="button"
          className="btn-icon"
          title="Ir a mi ubicación actual"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          style={{ padding: 6 }}
        >
          {locating ? <Loader2 size={14} className="spin" /> : <LocateFixed size={15} />}
        </button>
        <button type="submit" className="geocoder-btn" disabled={loading}>
          {loading ? <Loader2 size={14} className="spin" /> : 'Ir'}
        </button>
      </form>
      {open && (
        <div className="geocoder-results">
          {results.length === 0 ? (
            <div className="geocoder-empty">No se encontraron direcciones</div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                className="geocoder-item"
                onClick={() => handlePick(item)}
              >
                <MapPin size={13} style={{ flexShrink: 0, marginTop: 2, color: 'var(--brand)' }} />
                <span>{item.label}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
