import { createClient } from '@/lib/supabase/server';

export interface LayananItem {
  id: number;
  nama: string;
}

export interface OperatorItem {
  id: number;
  nama: string;
  prefix: string | null;
}

export async function getLayananAndOperator(): Promise<{
  layanan: LayananItem[];
  operators: OperatorItem[];
}> {
  try {
    const supabase = await createClient();
    const [layananRes, opRes] = await Promise.all([
      supabase.from('layanan').select('id,nama').order('nama', { ascending: true }),
      supabase.from('operator').select('id,nama,prefix').order('nama', { ascending: true }),
    ]);

    return {
      layanan: (layananRes.data as LayananItem[] | null) ?? [],
      operators: (opRes.data as OperatorItem[] | null) ?? [],
    };
  } catch {
    return { layanan: [], operators: [] };
  }
}
