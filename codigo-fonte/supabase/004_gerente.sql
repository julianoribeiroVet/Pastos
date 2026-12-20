-- Novo papel Gerente. O Dashboard aparece, só no computador, para Administrador, Gerente e Escritório.
alter table public.mp_usuarios drop constraint if exists mp_usuarios_papel_check,
  add constraint mp_usuarios_papel_check check (papel in ('Administrador','Gerente','Escritório','Campo'));

create or replace function public.mp_confere_acesso(p_papel text, p_todos boolean, p_retiros text[], p_permissoes text[])
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if public.mp_papel() is distinct from 'Administrador' then raise exception 'Só o Administrador libera acessos' using errcode = '42501'; end if;
  if p_papel is null or p_papel not in ('Administrador','Gerente','Escritório','Campo') then raise exception 'Papel inválido'; end if;
  if p_papel <> 'Administrador' and not coalesce(p_todos, false) and coalesce(cardinality(p_retiros), 0) = 0 then raise exception 'Marque pelo menos um retiro'; end if;
  if not coalesce(p_permissoes, '{}') <@ array['rebanho','permanencias','livro','lotacao','avisos','pastos','retiros','nascimento','refugo','entconf','morte','venda','confinamento','ajuste','saldo','categoria','cadastrar','cadcat','corrigir'] then raise exception 'Permissão inválida'; end if;
  if exists (select 1 from unnest(p_retiros) x where not exists (select 1 from public.mp_retiros r where r.id = x and not r.excluido)) then raise exception 'Retiro inexistente'; end if;
end $$;
