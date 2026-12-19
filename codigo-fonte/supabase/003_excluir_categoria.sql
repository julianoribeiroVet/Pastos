-- Excluir categoria: só a que nunca entrou em movimento, em nenhum retiro.
-- A exclusão é uma marca (excluido = true), para valer também para as categorias que já vêm no app.
create or replace function public.mp_categoria_guarda()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.excluido and exists (select 1 from public.mp_movs m where not m.excluido and (m.itens ? new.id or m.para = new.id)) then
    raise exception 'Esta categoria já tem movimentos e não pode ser excluída. Deixe fora de uso'; end if;
  return new;
end $$;
revoke all on function public.mp_categoria_guarda() from public, anon, authenticated;
drop trigger if exists guarda on public.mp_categorias;
create trigger guarda before insert or update on public.mp_categorias for each row execute function public.mp_categoria_guarda();
