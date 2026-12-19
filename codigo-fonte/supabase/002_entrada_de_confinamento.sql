-- Entrada com motivo Confinamento (gado que volta do confinamento). Permissão: entconf
create or replace function public.mp_operacao(p_tipo text, p_motivo text, p_origem text, p_destino text)
returns text language sql stable security definer set search_path = public as $$
  select case p_tipo
    when 'transferencia' then case when (select retiro from public.mp_pastos where id = p_origem) = (select retiro from public.mp_pastos where id = p_destino) then 'pastos' else 'retiros' end
    when 'entrada' then case p_motivo when 'Nascimento' then 'nascimento' when 'Refugo de cocho' then 'refugo' when 'Confinamento' then 'entconf' when 'Saldo inicial' then 'saldo' end
    when 'saida' then case p_motivo when 'Morte' then 'morte' when 'Venda' then 'venda' when 'Confinamento' then 'confinamento' end
    when 'ajuste' then 'ajuste' when 'categoria' then 'categoria' end
$$;

alter table public.mp_usuarios drop constraint if exists mp_usuarios_permissoes_check;
alter table public.mp_usuarios add constraint mp_usuarios_permissoes_check check (permissoes <@ array['rebanho','permanencias','livro','lotacao','avisos','pastos','retiros','nascimento','refugo','entconf','morte','venda','confinamento','ajuste','saldo','categoria','cadastrar','corrigir']);

create or replace function public.mp_confere_acesso(p_papel text, p_todos boolean, p_retiros text[], p_permissoes text[])
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if public.mp_papel() is distinct from 'Administrador' then raise exception 'Só o Administrador libera acessos' using errcode = '42501'; end if;
  if p_papel is null or p_papel not in ('Administrador','Escritório','Campo') then raise exception 'Papel inválido'; end if;
  if p_papel <> 'Administrador' and not coalesce(p_todos, false) and coalesce(cardinality(p_retiros), 0) = 0 then raise exception 'Marque pelo menos um retiro'; end if;
  if not coalesce(p_permissoes, '{}') <@ array['rebanho','permanencias','livro','lotacao','avisos','pastos','retiros','nascimento','refugo','entconf','morte','venda','confinamento','ajuste','saldo','categoria','cadastrar','corrigir'] then raise exception 'Permissão inválida'; end if;
  if exists (select 1 from unnest(p_retiros) x where not exists (select 1 from public.mp_retiros r where r.id = x and not r.excluido)) then raise exception 'Retiro inexistente'; end if;
end $$;
