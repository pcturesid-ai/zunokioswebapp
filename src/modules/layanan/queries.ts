import { createClient } from '@/lib/supabase/server';

export interface UserItem {
  id: number;
  nama: string;
}

export async function getLayananAndOperator(): Promise<{
  layanan: UserItem[];
  operators: UserItem[];
}> {
  try {
    const supabase = await createClient();
    const [layananRes, opRes] = await Promise.all([
      supabase.from('layanan').select('id,nama').order('nama', { ascending: true }),
      supabase.from('operator').select('id,nama').order('nama', { ascending: true }),
    ]);

    return {
      layanan: (layananRes.data as UserItem[] | null) ?? [],
      operators: (opRes.data as UserItem[] | null) ?? [],
    };
  } catch {
    return { layanan: [], operators: [] };
  }
}
