import { supabase, isSupabaseConfigured } from './supabaseClient';

const BRANCHES_STORAGE_KEY = 'mi_gusto_branches_v1';

function readLocalBranches() {
  try {
    const raw = localStorage.getItem(BRANCHES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalBranches(branches) {
  localStorage.setItem(BRANCHES_STORAGE_KEY, JSON.stringify(branches));
}

export const branchesService = {
  async getAll() {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .order('name', { ascending: true });
      if (error) {
        // Graceful fallback if user hasn't created the branches table yet
        console.warn('No se pudo leer la tabla branches en Supabase:', error.message);
        return [];
      }
      return data || [];
    }
    return readLocalBranches();
  },

  async create(branchData) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('branches')
        .insert([
          {
            name: branchData.name,
            address: branchData.address || '',
            lat: branchData.lat,
            lng: branchData.lng,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const branches = readLocalBranches();
    const created = {
      id: crypto.randomUUID ? crypto.randomUUID() : `br-${Date.now()}`,
      name: branchData.name,
      address: branchData.address || '',
      lat: branchData.lat,
      lng: branchData.lng,
      created_at: new Date().toISOString(),
    };
    writeLocalBranches([...branches, created]);
    return created;
  },

  async remove(id) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('branches').delete().eq('id', id);
      if (error) throw error;
      return true;
    }
    const branches = readLocalBranches();
    writeLocalBranches(branches.filter((b) => b.id !== id));
    return true;
  },
};
