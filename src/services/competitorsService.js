import { supabase, isSupabaseConfigured } from './supabaseClient';

const COMPETITORS_STORAGE_KEY = 'mi_gusto_competitors_v1';

function readLocalCompetitors() {
  try {
    const raw = localStorage.getItem(COMPETITORS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalCompetitors(items) {
  localStorage.setItem(COMPETITORS_STORAGE_KEY, JSON.stringify(items));
}

export const competitorsService = {
  async getAll() {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('competitors')
        .select('*')
        .order('brand', { ascending: true });
      if (error) {
        console.warn('No se pudo leer la tabla competitors en Supabase:', error.message);
        return readLocalCompetitors();
      }
      return data || [];
    }
    return readLocalCompetitors();
  },

  async create(item) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('competitors')
        .insert([
          {
            brand: item.brand,
            name: item.name || '',
            address: item.address || '',
            lat: item.lat,
            lng: item.lng,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const items = readLocalCompetitors();
    const created = {
      id: crypto.randomUUID ? crypto.randomUUID() : `cmp-${Date.now()}`,
      brand: item.brand,
      name: item.name || '',
      address: item.address || '',
      lat: item.lat,
      lng: item.lng,
      created_at: new Date().toISOString(),
    };
    writeLocalCompetitors([...items, created]);
    return created;
  },

  async remove(id) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('competitors').delete().eq('id', id);
      if (error) throw error;
      return true;
    }
    const items = readLocalCompetitors();
    writeLocalCompetitors(items.filter((c) => c.id !== id));
    return true;
  },
};
