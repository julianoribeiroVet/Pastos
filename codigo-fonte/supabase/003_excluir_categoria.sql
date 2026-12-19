-- Categorias: só o Administrador, ou quem ele autorizar (permissão cadcat), inclui, edita e exclui.
alter table public.mp_usuarios drop constraint if exists mp_usuarios_permissoes_check,
  add constraint mp_usuarios_permissoes_check check (permissoes <@ array['rebanho','permanencias','livro','lotacao','avisos','pastos','retiros','nascimento','refugo','entconf','morte','venda','confinamento','ajuste','saldo','categoria','cadastrar','cadcat','corrigir']);

create or replace function public.mp_confere_acesso(p_papel text, p_todos boolean, p_retiros text[], p_permissoes text[])
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if public.mp_papel() is distinct from 'Administrador' then raise exception 'Só o Administrador libera acessos' using errcode = '42501'; end if;
  if p_papel is null or p_papel not in ('Administrador','Escritório','Campo') then raise exception 'Papel inválido'; end if;
  if p_papel <> 'Administrador' and not coalesce(p_todos, false) and coalesce(cardinality(p_retiros), 0) = 0 then raise exception 'Marque pelo menos um retiro'; end if;
  if not coalesce(p_permissoes, '{}') <@ array['rebanho','permanencias','livro','lotacao','avisos','pastos','retiros','nascimento','refugo','entconf','morte','venda','confinamento','ajuste','saldo','categoria','cadastrar','cadcat','corrigir'] then raise exception 'Permissão inválida'; end if;
  if exists (select 1 from unnest(p_retiros) x where not exists (select 1 from public.mp_retiros r where r.id = x and not r.excluido)) then raise exception 'Retiro inexistente'; end if;
end $$;

alter policy mp_categorias_criar on public.mp_categorias with check ((select public.mp_tem('cadcat')));
alter policy mp_categorias_mudar on public.mp_categorias using ((select public.mp_tem('cadcat'))) with check ((select public.mp_tem('cadcat')));

-- Categoria que já entrou em movimento, em qualquer retiro, não é excluída
create or replace function public.mp_categoria_guarda()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.excluido and exists (select 1 from public.mp_movs m where not m.excluido and (m.itens ? new.id or m.para = new.id)) then
    raise exception 'Esta categoria já tem movimentos e não pode ser excluída. Deixe fora de uso'; end if;
  return new;
end $$;
revoke all on function public.mp_categoria_guarda() from public, anon, authenticated;
create or replace trigger guarda before insert or update on public.mp_categorias for each row execute function public.mp_categoria_guarda();
