-- Morte: número do animal e causa da morte, em campos próprios.
-- O app exige os dois; o banco não exige, para não recusar lançamentos de aparelhos ainda na versão antiga.
alter table public.mp_movs add column if not exists animal text not null default '' check (length(animal) <= 300);
alter table public.mp_movs add column if not exists causa text not null default '' check (length(causa) <= 120);
