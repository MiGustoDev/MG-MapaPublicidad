import { supabase, isSupabaseConfigured } from './supabaseClient';

const STORAGE_KEY = 'mi_gusto_ad_points_v1';
const BUCKET_NAME = 'ad-images';

const DEMO_POINTS = [
  {
    id: 'demo-1',
    title: 'Cartel Séxtuple Av. Santa Fe y Pueyrredón',
    description: 'Cartel iluminado orientado al tránsito hacia Palermo. Excelente visibilidad nocturna.',
    address: 'Av. Santa Fe 2450, CABA',
    type: 'Vía Pública / Séxtuple',
    provider: 'Atacama',
    startDate: '2026-11-01',
    endDate: '2027-02-28',
    imageUrl: '',
    notes: 'Revisar iluminación en enero.',
    lat: -34.5945,
    lng: -58.4027,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-2',
    title: 'Pantalla LED Obelisco',
    description: 'Pauta rotativa cada 2 minutos en franja horaria de 08:00 a 22:00.',
    address: 'Av. 9 de Julio y Corrientes, CABA',
    type: 'Pantalla LED',
    provider: 'PC Vía Pública',
    startDate: '2026-12-01',
    endDate: '2027-01-03',
    imageUrl: '',
    notes: 'Confirmar renovación con proveedor antes de fin de mes.',
    lat: -34.6037,
    lng: -58.3816,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-3',
    title: 'Medianera Av. Cabildo y Juramento',
    description: 'Lona vinílica de gran formato en zona comercial de Belgrano.',
    address: 'Av. Cabildo 2100, CABA',
    type: 'Medianera / Lona',
    provider: 'Sarmiento',
    startDate: '2026-09-15',
    endDate: '2026-12-10',
    imageUrl: '',
    notes: 'Pauta vencida, verificar retiro o renovación.',
    lat: -34.5623,
    lng: -58.4562,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-4',
    title: 'Estación Palermo - Línea D',
    description: 'Cartelería en andén y escaleras de acceso principal.',
    address: 'Av. Santa Fe 4600, CABA',
    type: 'Subte / Transporte',
    provider: 'SubTV',
    startDate: '2027-01-05',
    endDate: '2027-03-31',
    imageUrl: '',
    notes: 'Aprobado por diseño, pendiente de instalación.',
    lat: -34.5781,
    lng: -58.4258,
    createdAt: new Date().toISOString(),
  },
];

export const AD_TYPES = [
  'Vía Pública / Séxtuple',
  'Pantalla LED',
  'Medianera / Lona',
  'Subte / Transporte',
  'Chupete / Refugio',
  'Cartel en Local',
  'Otro',
];

export const PHYSICAL_STATUSES = [
  { value: 'ok', label: 'OK / Visible' },
  { value: 'pendiente', label: 'Pendiente instalación' },
  { value: 'luz_apagada', label: 'Luz apagada' },
  { value: 'danado', label: 'Dañado / Revisar' },
];

export function getPhysicalStatusLabel(status) {
  const found = PHYSICAL_STATUSES.find((s) => s.value === status);
  return found ? found.label : 'OK / Visible';
}

export function formatCurrency(amount) {
  if (amount === null || amount === undefined || amount === '') return '—';
  const num = Number(amount);
  if (!Number.isFinite(num)) return '—';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(num);
}

export function getPointStatus(point) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (point.startDate) {
    const start = new Date(`${point.startDate}T00:00:00`);
    if (start > today) return 'planificada';
  }

  if (point.endDate) {
    const end = new Date(`${point.endDate}T00:00:00`);
    const diffDays = Math.ceil((end - today) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'vencida';
    if (diffDays <= 15) return 'por_vencer';
  }

  return 'activa';
}

export function getStatusLabel(status) {
  const map = {
    activa: 'Activa',
    por_vencer: 'Por vencer',
    vencida: 'Vencida',
    planificada: 'Planificada',
  };
  return map[status] || status;
}

export function getDaysRemainingText(point) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (point.startDate) {
    const start = new Date(`${point.startDate}T00:00:00`);
    if (start > today) {
      const diff = Math.ceil((start - today) / (1000 * 60 * 60 * 24));
      return `Inicia en ${diff} día${diff === 1 ? '' : 's'}`;
    }
  }

  if (!point.endDate) return 'Sin vencimiento';

  const end = new Date(`${point.endDate}T00:00:00`);
  const diffDays = Math.ceil((end - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const ago = Math.abs(diffDays);
    return `Venció hace ${ago} día${ago === 1 ? '' : 's'}`;
  }
  if (diffDays === 0) return 'Vence hoy';
  return `Vence en ${diffDays} día${diffDays === 1 ? '' : 's'}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_POINTS));
      return DEMO_POINTS;
    }
    return JSON.parse(raw);
  } catch {
    return DEMO_POINTS;
  }
}

function writeStorage(points) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(points));
}

function fromDbRow(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    address: row.address || '',
    type: row.type || AD_TYPES[0],
    provider: row.provider || '',
    campaign: row.campaign || '',
    monthlyCost: row.monthly_cost ?? '',
    physicalStatus: row.physical_status || 'ok',
    startDate: row.start_date || '',
    endDate: row.end_date || '',
    imageUrl: row.image_url || '',
    notes: row.notes || '',
    lat: row.lat,
    lng: row.lng,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toDbRow(point) {
  const cost =
    point.monthlyCost === '' || point.monthlyCost === null || point.monthlyCost === undefined
      ? null
      : Number(point.monthlyCost);
  return {
    title: point.title,
    description: point.description || '',
    address: point.address || '',
    type: point.type || AD_TYPES[0],
    provider: point.provider || '',
    campaign: point.campaign || '',
    monthly_cost: Number.isFinite(cost) ? cost : null,
    physical_status: point.physicalStatus || 'ok',
    start_date: point.startDate || null,
    end_date: point.endDate || null,
    image_url: point.imageUrl || '',
    notes: point.notes || '',
    lat: point.lat,
    lng: point.lng,
  };
}

export function exportPointsToCsv(points) {
  const headers = [
    'Título',
    'Estado',
    'Estado físico',
    'Campaña',
    'Tipo',
    'Proveedor',
    'Inversión mensual',
    'Dirección',
    'Fecha inicio',
    'Fecha vencimiento',
    'Latitud',
    'Longitud',
    'Descripción',
    'Notas',
    'Imagen URL',
  ];

  const escape = (val) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = points.map((p) =>
    [
      p.title,
      getStatusLabel(getPointStatus(p)),
      getPhysicalStatusLabel(p.physicalStatus),
      p.campaign || '',
      p.type,
      p.provider,
      p.monthlyCost !== '' && p.monthlyCost !== null && p.monthlyCost !== undefined
        ? p.monthlyCost
        : '',
      p.address,
      formatDate(p.startDate),
      formatDate(p.endDate),
      p.lat,
      p.lng,
      p.description,
      p.notes,
      p.imageUrl && !p.imageUrl.startsWith('data:') ? p.imageUrl : '',
    ]
      .map(escape)
      .join(';')
  );

  // UTF-8 BOM + semicolon separator so Excel in Spanish opens columns & accents properly
  const csvContent = '\uFEFF' + [headers.map(escape).join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `mi-gusto-publicidades-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractStoragePath(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  const pathWithQuery = imageUrl.slice(idx + marker.length);
  return decodeURIComponent(pathWithQuery.split('?')[0]);
}

async function deleteStorageImageByUrl(imageUrl) {
  if (!isSupabaseConfigured || !supabase) return;
  const path = extractStoragePath(imageUrl);
  if (!path) return;
  try {
    await supabase.storage.from(BUCKET_NAME).remove([path]);
  } catch (err) {
    console.warn('No se pudo eliminar la imagen anterior del storage:', err);
  }
}

export function exportPointsToPdf(points) {
  const today = new Date().toLocaleDateString('es-AR');
  const rowsHtml = points
    .map((p) => {
      const status = getStatusLabel(getPointStatus(p));
      return `
        <tr>
          <td><strong>${escapeHtml(p.title)}</strong></td>
          <td>${escapeHtml(status)}</td>
          <td>${escapeHtml(p.type || '—')}</td>
          <td>${escapeHtml(p.provider || '—')}</td>
          <td>${escapeHtml(p.address || '—')}</td>
          <td>${escapeHtml(formatDate(p.startDate))}</td>
          <td>${escapeHtml(formatDate(p.endDate))}</td>
        </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Reporte de Publicidades - Mi Gusto</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111827; padding: 24px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e11d48; padding-bottom: 12px; margin-bottom: 16px; }
    h1 { font-size: 20px; margin: 0; }
    .meta { font-size: 12px; color: #6b7280; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; }
    th { background: #f9fafb; font-weight: 700; }
    tr:nth-child(even) { background: #fcfcfd; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Mi Gusto — Reporte de Publicidades</h1>
      <div class="meta">Total de puntos: ${points.length}</div>
    </div>
    <div class="meta">Generado el ${escapeHtml(today)}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Título</th>
        <th>Estado</th>
        <th>Tipo</th>
        <th>Proveedor</th>
        <th>Dirección</th>
        <th>Inicio</th>
        <th>Vencimiento</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="7" style="text-align:center;">Sin puntos para mostrar</td></tr>'}
    </tbody>
  </table>
  <script>
    window.onload = function() { window.print(); };
  </script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1000,height=700');
  if (!win) {
    return false;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1400;

async function compressImageFile(file) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Seleccioná un archivo de imagen válido (JPG, PNG o WebP).');
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('La imagen supera el máximo permitido de 15 MB.');
  }

  // Skip canvas re-encoding for small SVGs or if browser canvas is unavailable
  if (file.type === 'image/svg+xml' || typeof document === 'undefined') {
    return file;
  }

  const bitmap = await new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo procesar la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });

  let { width, height } = bitmap;
  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    const ratio = Math.min(MAX_IMAGE_DIMENSION / width, MAX_IMAGE_DIMENSION / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;

  ctx.drawImage(bitmap, 0, 0, width, height);

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.82)
  );
  if (!blob) return file;

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'imagen';
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

export const adPointsService = {
  isCloudEnabled() {
    return isSupabaseConfigured;
  },

  async getAll() {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('ad_points')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(fromDbRow);
    }
    return readStorage();
  },

  async create(pointData) {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('ad_points')
        .insert([toDbRow(pointData)])
        .select()
        .single();
      if (error) throw error;
      return fromDbRow(data);
    }
    const points = readStorage();
    const newPoint = {
      ...pointData,
      id: crypto.randomUUID ? crypto.randomUUID() : `pt-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    writeStorage([newPoint, ...points]);
    return newPoint;
  },

  async update(id, updates) {
    if (isSupabaseConfigured) {
      let previousImageUrl = '';
      if (updates.imageUrl !== undefined) {
        const { data: existing } = await supabase
          .from('ad_points')
          .select('image_url')
          .eq('id', id)
          .single();
        previousImageUrl = existing?.image_url || '';
      }

      const payload = {};
      if (updates.title !== undefined) payload.title = updates.title;
      if (updates.description !== undefined) payload.description = updates.description;
      if (updates.address !== undefined) payload.address = updates.address;
      if (updates.type !== undefined) payload.type = updates.type;
      if (updates.provider !== undefined) payload.provider = updates.provider;
      if (updates.campaign !== undefined) payload.campaign = updates.campaign;
      if (updates.monthlyCost !== undefined) {
        const cost =
          updates.monthlyCost === '' || updates.monthlyCost === null
            ? null
            : Number(updates.monthlyCost);
        payload.monthly_cost = Number.isFinite(cost) ? cost : null;
      }
      if (updates.physicalStatus !== undefined) payload.physical_status = updates.physicalStatus;
      if (updates.startDate !== undefined) payload.start_date = updates.startDate || null;
      if (updates.endDate !== undefined) payload.end_date = updates.endDate || null;
      if (updates.imageUrl !== undefined) payload.image_url = updates.imageUrl;
      if (updates.notes !== undefined) payload.notes = updates.notes;
      if (updates.lat !== undefined) payload.lat = updates.lat;
      if (updates.lng !== undefined) payload.lng = updates.lng;
      payload.updated_at = new Date().toISOString();

      const { data, error } = await supabase
        .from('ad_points')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;

      if (
        updates.imageUrl !== undefined &&
        previousImageUrl &&
        previousImageUrl !== updates.imageUrl
      ) {
        await deleteStorageImageByUrl(previousImageUrl);
      }

      return fromDbRow(data);
    }
    const points = readStorage();
    const updated = points.map((p) =>
      p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
    );
    writeStorage(updated);
    return updated.find((p) => p.id === id);
  },

  async remove(id) {
    if (isSupabaseConfigured) {
      const { data: existing } = await supabase
        .from('ad_points')
        .select('image_url')
        .eq('id', id)
        .single();

      const { error } = await supabase.from('ad_points').delete().eq('id', id);
      if (error) throw error;

      if (existing?.image_url) {
        await deleteStorageImageByUrl(existing.image_url);
      }
      return true;
    }
    const points = readStorage();
    writeStorage(points.filter((p) => p.id !== id));
    return true;
  },

  deleteImageByUrl: deleteStorageImageByUrl,

  async uploadImage(file) {
    const processedFile = await compressImageFile(file);

    if (isSupabaseConfigured) {
      const ext = processedFile.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(fileName, processedFile, { cacheControl: '3600', upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(fileName);
      return data.publicUrl;
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
      reader.readAsDataURL(processedFile);
    });
  },
};
