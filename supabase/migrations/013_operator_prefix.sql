-- Tambah kolom prefix pada operator (dipisah koma tanpa spasi, mis. "0811,0812,0813")
-- Mengikuti standar prefix nomor operator Indonesia (Serpul).
alter table public.operator
  add column if not exists prefix text;

create policy "operator_update_own" on public.operator
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
