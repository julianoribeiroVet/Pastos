-- =====================================================================
--  MANEJO DE PASTOS: tabelas (prefixo mp_), acessos por retiro e regras
--  Projeto Supabase "Gestão em Pecuária". Não altera nenhuma tabela gr_.
--
--  Acessos (só o Administrador muda)
--    Administrador  tudo, em todos os retiros; configurações e acessos
--    demais         só os retiros marcados e só as permissões marcadas em mp_usuarios.permissoes
--                   ver:    rebanho, permanencias, livro, lotacao, avisos
--                   lançar: pastos, retiros, nascimento, refugo, morte, venda, confinamento, ajuste, saldo, categoria, cadastrar, corrigir
--                   "Escritório" e "Campo" são só o nome do conjunto que a tela já deixa marcado
--  As permissões de ver escolhem o que a tela mostra; retiros e lançamentos são travados aqui no banco.
--  O login é o mesmo dos outros apps; o acesso a ESTE app é liberado à parte.
-- =====================================================================

create table if not exists public.mp_config (
  id int primary key default 1 check (id = 1),
  nome text not null default 'JS Rural' check (length(nome) between 1 and 60),
  logo text check (logo is null or (logo like 'data:image/%' and length(logo) < 400000)),
  atualizado_em timestamptz not null default now()
);
insert into public.mp_config (id) values (1) on conflict do nothing;

create table if not exists public.mp_usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  login text not null,
  papel text not null default 'Campo' check (papel in ('Administrador','Escritório','Campo')),
  todos boolean not null default false,          -- vê todos os retiros
  retiros text[] not null default '{}',          -- ou só estes
  permissoes text[] not null default '{}' check (permissoes <@ array['rebanho','permanencias','livro','lotacao','avisos','pastos','retiros','nascimento','morte','refugo','venda','confinamento','ajuste','saldo','categoria','cadastrar','corrigir']),
  ativo boolean not null default true,
  troca_senha boolean not null default false,
  criado_em timestamptz not null default now()
);
create table if not exists public.mp_senha_prov (
  id uuid primary key references public.mp_usuarios(id) on delete cascade,
  hash text not null
);

create table if not exists public.mp_retiros (
  id text primary key, nome text not null, ordem int not null default 0,
  excluido boolean not null default false, atualizado_em timestamptz not null default now()
);
create table if not exists public.mp_pastos (
  id text primary key, retiro text not null references public.mp_retiros(id), nome text not null,
  area numeric not null check (area > 0), capim text not null default 'Outro',
  descanso_min int not null default 28 check (descanso_min >= 0), ocup_max int check (ocup_max >= 0), lot_max numeric check (lot_max >= 0),
  vedado boolean not null default false, ordem int not null default 0,
  excluido boolean not null default false, atualizado_em timestamptz not null default now()
);
create index if not exists mp_pastos_retiro on public.mp_pastos (retiro);
create table if not exists public.mp_categorias (
  id text primary key, nome text not null, ua numeric not null check (ua > 0), ordem int not null default 0, oculta boolean not null default false,
  excluido boolean not null default false, atualizado_em timestamptz not null default now()
);
create table if not exists public.mp_movs (
  id text primary key,
  tipo text not null check (tipo in ('entrada','saida','transferencia','categoria','ajuste')),
  data date not null,
  origem text references public.mp_pastos(id), destino text references public.mp_pastos(id),
  itens jsonb not null, motivo text, para text, obs text not null default '' check (length(obs) <= 200),
  criado_app bigint not null default 0,          -- hora do aparelho: ordem dentro do dia
  criado_por uuid references auth.users(id) on delete set null, autor text not null default '',
  origem_nome text, destino_nome text,           -- 'PL-01 (Placa)': para quem vê só um dos lados
  excluido boolean not null default false, atualizado_em timestamptz not null default now()
);
create index if not exists mp_movs_origem on public.mp_movs (origem);
create index if not exists mp_movs_destino on public.mp_movs (destino);
create index if not exists mp_movs_atualizado on public.mp_movs (atualizado_em);

-- ---------- quem é a pessoa e o que ela vê ----------
create or replace function public.mp_papel()
returns text language sql stable security definer set search_path = public as $$
  select papel from public.mp_usuarios where id = auth.uid() and ativo and not troca_senha
$$;
create or replace function public.mp_ve(p_retiro text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mp_usuarios u where u.id = auth.uid() and u.ativo and not u.troca_senha
                 and (u.papel = 'Administrador' or u.todos or p_retiro = any (u.retiros)))
$$;
create or replace function public.mp_ve_pasto(p_pasto text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mp_pastos p join public.mp_usuarios u on u.id = auth.uid()
                 where p.id = p_pasto and u.ativo and not u.troca_senha
                   and (u.papel = 'Administrador' or u.todos or p.retiro = any (u.retiros)))
$$;
create or replace function public.mp_tem(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mp_usuarios u where u.id = auth.uid() and u.ativo and not u.troca_senha and (u.papel = 'Administrador' or p = any (u.permissoes)))
$$;
-- Nome da operação, que é também o nome da permissão
create or replace function public.mp_operacao(p_tipo text, p_motivo text, p_origem text, p_destino text)
returns text language sql stable security definer set search_path = public as $$
  select case p_tipo
    when 'transferencia' then case when (select retiro from public.mp_pastos where id = p_origem) = (select retiro from public.mp_pastos where id = p_destino) then 'pastos' else 'retiros' end
    when 'entrada' then case p_motivo when 'Nascimento' then 'nascimento' when 'Refugo de cocho' then 'refugo' when 'Saldo inicial' then 'saldo' end
    when 'saida' then case p_motivo when 'Morte' then 'morte' when 'Venda' then 'venda' when 'Confinamento' then 'confinamento' end
    when 'ajuste' then 'ajuste' when 'categoria' then 'categoria' end
$$;
-- Nomes dos pastos de outros retiros, só para quem pode movimentar entre retiros escolher o destino
create or replace function public.mp_destinos()
returns table (id text, nome text, retiro text, retiro_nome text) language sql stable security definer set search_path = public as $$
  select p.id, p.nome, p.retiro, r.nome from public.mp_pastos p join public.mp_retiros r on r.id = p.retiro
   where public.mp_tem('retiros') and not p.excluido and not r.excluido and not p.vedado and not public.mp_ve(p.retiro) order by r.ordem, p.ordem
$$;
-- Pode gravar este movimento? Os pastos envolvidos precisam ser de retiros liberados
create or replace function public.mp_pode_mov(p_tipo text, p_motivo text, p_origem text, p_destino text, p_corrige boolean)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (public.mp_tem(op) or (p_corrige and public.mp_tem('corrigir')))
     and (p_origem is null or public.mp_ve_pasto(p_origem))
     and (p_destino is null or public.mp_ve_pasto(p_destino) or (op = 'retiros' and public.mp_tem('retiros')))
     from (select public.mp_operacao(p_tipo, p_motivo, p_origem, p_destino) as op) x where op is not null), false)
$$;

-- ---------- conferências ----------
create or replace function public.mp_carimbo()
returns trigger language plpgsql set search_path = public as $$
begin new.atualizado_em := clock_timestamp(); return new; end $$;

create or replace function public.mp_movs_guarda()
returns trigger language plpgsql security definer set search_path = public as $$
declare v record;
begin
  new.atualizado_em := clock_timestamp();
  if tg_op = 'UPDATE' then
    new.criado_por := old.criado_por; new.autor := old.autor;
  else
    new.criado_por := auth.uid();
    new.autor := coalesce((select nome from public.mp_usuarios where id = auth.uid()), '');
  end if;
  if new.data > (now() at time zone 'America/Sao_Paulo')::date + 1 then raise exception 'A data não pode ser depois de hoje'; end if;
  if (new.origem is not null) <> (new.tipo <> 'entrada') or (new.destino is not null) <> (new.tipo in ('entrada','transferencia')) or new.origem = new.destino then
    raise exception 'Pastos incompatíveis com o tipo de movimento'; end if;
  if jsonb_typeof(new.itens) <> 'object' or new.itens = '{}'::jsonb then raise exception 'Informe as quantidades'; end if;
  for v in select value from jsonb_each(new.itens) loop
    if jsonb_typeof(v.value) <> 'number' or (v.value #>> '{}')::numeric <> trunc((v.value #>> '{}')::numeric)
       or (v.value #>> '{}')::numeric = 0 or (new.tipo <> 'ajuste' and (v.value #>> '{}')::numeric < 0) then
      raise exception 'Quantidade inválida'; end if;
  end loop;
  if new.tipo in ('entrada','saida') and public.mp_operacao(new.tipo, new.motivo, new.origem, new.destino) is null then
    raise exception 'Motivo de entrada ou saída não permitido'; end if;
  select p.nome || ' (' || r.nome || ')' into new.origem_nome from public.mp_pastos p join public.mp_retiros r on r.id = p.retiro where p.id = new.origem;
  select p.nome || ' (' || r.nome || ')' into new.destino_nome from public.mp_pastos p join public.mp_retiros r on r.id = p.retiro where p.id = new.destino;
  if new.tipo = 'categoria' and new.para is null then raise exception 'Informe a nova categoria'; end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['mp_config','mp_retiros','mp_pastos','mp_categorias'] loop
    execute format('drop trigger if exists carimbo on public.%I', t);
    execute format('create trigger carimbo before insert or update on public.%I for each row execute function public.mp_carimbo()', t);
  end loop;
end $$;
drop trigger if exists guarda on public.mp_movs;
create trigger guarda before insert or update on public.mp_movs for each row execute function public.mp_movs_guarda();

-- ---------- regras de leitura e gravação (RLS) ----------
alter table public.mp_config enable row level security;
alter table public.mp_usuarios enable row level security;
alter table public.mp_senha_prov enable row level security;
alter table public.mp_retiros enable row level security;
alter table public.mp_pastos enable row level security;
alter table public.mp_categorias enable row level security;
alter table public.mp_movs enable row level security;

revoke all on public.mp_config, public.mp_usuarios, public.mp_senha_prov, public.mp_retiros, public.mp_pastos, public.mp_categorias, public.mp_movs from anon, authenticated;
grant select on public.mp_usuarios to authenticated;
grant select, update on public.mp_config to authenticated;
grant select, insert, update on public.mp_retiros, public.mp_pastos, public.mp_categorias, public.mp_movs to authenticated;
-- Ninguém apaga linha pela API: excluir é marcar excluido = true, e o histórico fica.

drop policy if exists mp_config_ler on public.mp_config;
create policy mp_config_ler on public.mp_config for select to authenticated using ((select public.mp_papel()) is not null);
drop policy if exists mp_config_mudar on public.mp_config;
create policy mp_config_mudar on public.mp_config for update to authenticated
  using ((select public.mp_papel()) = 'Administrador') with check ((select public.mp_papel()) = 'Administrador');

drop policy if exists mp_usuarios_ler on public.mp_usuarios;
create policy mp_usuarios_ler on public.mp_usuarios for select to authenticated
  using (id = (select auth.uid()) or (select public.mp_papel()) = 'Administrador');

drop policy if exists mp_retiros_ler on public.mp_retiros;
create policy mp_retiros_ler on public.mp_retiros for select to authenticated using (public.mp_ve(id));
drop policy if exists mp_retiros_criar on public.mp_retiros;
create policy mp_retiros_criar on public.mp_retiros for insert to authenticated
  with check ((select public.mp_tem('cadastrar')) and public.mp_ve(id));
drop policy if exists mp_retiros_mudar on public.mp_retiros;
create policy mp_retiros_mudar on public.mp_retiros for update to authenticated
  using ((select public.mp_tem('cadastrar')) and public.mp_ve(id))
  with check ((select public.mp_tem('cadastrar')) and public.mp_ve(id));

drop policy if exists mp_pastos_ler on public.mp_pastos;
create policy mp_pastos_ler on public.mp_pastos for select to authenticated using (public.mp_ve(retiro));
drop policy if exists mp_pastos_criar on public.mp_pastos;
create policy mp_pastos_criar on public.mp_pastos for insert to authenticated
  with check ((select public.mp_tem('cadastrar')) and public.mp_ve(retiro));
drop policy if exists mp_pastos_mudar on public.mp_pastos;
create policy mp_pastos_mudar on public.mp_pastos for update to authenticated
  using ((select public.mp_tem('cadastrar')) and public.mp_ve(retiro))
  with check ((select public.mp_tem('cadastrar')) and public.mp_ve(retiro));

drop policy if exists mp_categorias_ler on public.mp_categorias;
create policy mp_categorias_ler on public.mp_categorias for select to authenticated using ((select public.mp_papel()) is not null);
drop policy if exists mp_categorias_criar on public.mp_categorias;
create policy mp_categorias_criar on public.mp_categorias for insert to authenticated with check ((select public.mp_tem('cadastrar')));
drop policy if exists mp_categorias_mudar on public.mp_categorias;
create policy mp_categorias_mudar on public.mp_categorias for update to authenticated
  using ((select public.mp_tem('cadastrar'))) with check ((select public.mp_tem('cadastrar')));

-- Movimento aparece para quem vê o pasto de saída ou o de chegada
drop policy if exists mp_movs_ler on public.mp_movs;
create policy mp_movs_ler on public.mp_movs for select to authenticated using (public.mp_ve_pasto(origem) or public.mp_ve_pasto(destino));
drop policy if exists mp_movs_criar on public.mp_movs;
create policy mp_movs_criar on public.mp_movs for insert to authenticated with check (public.mp_pode_mov(tipo, motivo, origem, destino, false));
-- Cada um mexe no que ele mesmo lançou (Desfazer); no dos outros, só com a permissão corrigir
drop policy if exists mp_movs_mudar on public.mp_movs;
create policy mp_movs_mudar on public.mp_movs for update to authenticated
  using (public.mp_pode_mov(tipo, motivo, origem, destino, true) and (criado_por = (select auth.uid()) or public.mp_tem('corrigir')))
  with check (public.mp_pode_mov(tipo, motivo, origem, destino, true));

-- ---------- acessos (só Administrador) ----------
create or replace function public.mp_confere_acesso(p_papel text, p_todos boolean, p_retiros text[], p_permissoes text[])
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if public.mp_papel() is distinct from 'Administrador' then raise exception 'Só o Administrador libera acessos' using errcode = '42501'; end if;
  if p_papel is null or p_papel not in ('Administrador','Escritório','Campo') then raise exception 'Papel inválido'; end if;
  if p_papel <> 'Administrador' and not coalesce(p_todos, false) and coalesce(cardinality(p_retiros), 0) = 0 then raise exception 'Marque pelo menos um retiro'; end if;
  if not coalesce(p_permissoes, '{}') <@ array['rebanho','permanencias','livro','lotacao','avisos','pastos','retiros','nascimento','morte','refugo','venda','confinamento','ajuste','saldo','categoria','cadastrar','corrigir'] then raise exception 'Permissão inválida'; end if;
  if exists (select 1 from unnest(p_retiros) x where not exists (select 1 from public.mp_retiros r where r.id = x and not r.excluido)) then raise exception 'Retiro inexistente'; end if;
end $$;

-- Cria o acesso. Se o usuário já existe nos outros apps, só libera este, com a mesma senha.
create or replace function public.mp_criar_acesso(p_login text, p_nome text, p_papel text, p_todos boolean, p_retiros text[], p_permissoes text[], p_senha text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v_login text := lower(trim(p_login)); v_email text; v_id uuid; v_hash text; v_novo boolean := false;
begin
  perform public.mp_confere_acesso(p_papel, p_todos, p_retiros, p_permissoes);
  if v_login !~ '^[a-z0-9._-]{3,30}$' and v_login !~ '^[^@ ]+@[^@ ]+\.[^@ ]+$' then
    raise exception 'Usuário inválido: use de 3 a 30 letras minúsculas sem acento, números, ponto ou traço'; end if;
  if coalesce(trim(p_nome), '') = '' then raise exception 'Informe o nome'; end if;
  v_email := case when v_login like '%@%' then v_login else v_login || '@iatf.local' end;
  select id into v_id from auth.users where lower(email) = v_email;
  if v_id is null then
    if v_login like '%@%' then raise exception 'Não existe conta com esse e-mail. Crie com um nome de usuário'; end if;
    if length(coalesce(p_senha, '')) < 6 then raise exception 'A senha provisória precisa ter pelo menos 6 caracteres'; end if;
    v_id := gen_random_uuid(); v_hash := crypt(p_senha, gen_salt('bf', 10)); v_novo := true;
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, v_hash, now(),
            '{"provider":"email","providers":["email"]}', jsonb_build_object('nome', p_nome, 'login', v_login), now(), now(), '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false), 'email', now(), now(), now());
  elsif exists (select 1 from public.mp_usuarios where id = v_id) then
    raise exception 'O usuário "%" já tem acesso a este app', v_login;
  end if;
  insert into public.mp_usuarios (id, nome, login, papel, todos, retiros, permissoes, troca_senha)
  values (v_id, trim(p_nome), v_login, p_papel, p_papel = 'Administrador' or coalesce(p_todos, false), coalesce(p_retiros, '{}'), coalesce(p_permissoes, '{}'), v_novo);
  if v_novo then insert into public.mp_senha_prov values (v_id, v_hash); end if;
  return jsonb_build_object('id', v_id, 'novo', v_novo);
end $$;

create or replace function public.mp_mudar_acesso(p_id uuid, p_nome text, p_papel text, p_todos boolean, p_retiros text[], p_permissoes text[], p_ativo boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.mp_confere_acesso(p_papel, p_todos, p_retiros, p_permissoes);
  if coalesce(trim(p_nome), '') = '' then raise exception 'Informe o nome'; end if;
  if p_id = auth.uid() and (p_papel <> 'Administrador' or not coalesce(p_ativo, false)) then raise exception 'Você não pode tirar o seu próprio acesso'; end if;
  update public.mp_usuarios set nome = trim(p_nome), papel = p_papel, todos = p_papel = 'Administrador' or coalesce(p_todos, false),
         retiros = coalesce(p_retiros, '{}'), permissoes = coalesce(p_permissoes, '{}'), ativo = coalesce(p_ativo, false) where id = p_id;
  if not found then raise exception 'Acesso não encontrado'; end if;
end $$;

-- Nova senha provisória. A conta é a mesma dos outros apps, então só vale para quem não é Administrador em nenhum deles
create or replace function public.mp_nova_senha(p_id uuid, p_senha text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare v_hash text; v_adm boolean := false;
begin
  if public.mp_papel() is distinct from 'Administrador' then raise exception 'Só o Administrador muda senhas' using errcode = '42501'; end if;
  if length(coalesce(p_senha, '')) < 6 then raise exception 'A senha precisa ter pelo menos 6 caracteres'; end if;
  if not exists (select 1 from public.mp_usuarios where id = p_id) then raise exception 'Acesso não encontrado'; end if;
  if to_regclass('public.gr_usuarios') is not null then
    execute 'select exists (select 1 from public.gr_usuarios where id = $1 and perfil = ''Administrador'')' into v_adm using p_id;
  end if;
  if v_adm or exists (select 1 from public.mp_usuarios where id = p_id and papel = 'Administrador') then
    raise exception 'A senha de um Administrador só ele mesmo troca'; end if;
  v_hash := crypt(p_senha, gen_salt('bf', 10));
  update auth.users set encrypted_password = v_hash, updated_at = now() where id = p_id;
  update public.mp_usuarios set troca_senha = true where id = p_id;
  insert into public.mp_senha_prov values (p_id, v_hash) on conflict (id) do update set hash = excluded.hash;
end $$;

-- Chamada depois que a pessoa troca a senha provisória: libera o acesso
create or replace function public.mp_senha_trocada()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'É preciso estar logado'; end if;
  if exists (select 1 from public.mp_senha_prov p join auth.users u on u.id = p.id where p.id = auth.uid() and p.hash = u.encrypted_password) then
    raise exception 'A senha ainda é a provisória'; end if;
  delete from public.mp_senha_prov where id = auth.uid();
  update public.mp_usuarios set troca_senha = false where id = auth.uid();
end $$;

revoke all on function public.mp_papel(), public.mp_ve(text), public.mp_ve_pasto(text), public.mp_pode_mov(text, text, text, text, boolean), public.mp_tem(text), public.mp_operacao(text, text, text, text), public.mp_destinos(),
  public.mp_carimbo(), public.mp_movs_guarda(), public.mp_confere_acesso(text, boolean, text[], text[]),
  public.mp_criar_acesso(text, text, text, boolean, text[], text[], text), public.mp_mudar_acesso(uuid, text, text, boolean, text[], text[], boolean),
  public.mp_nova_senha(uuid, text), public.mp_senha_trocada() from public, anon, authenticated;
grant execute on function public.mp_papel(), public.mp_ve(text), public.mp_ve_pasto(text), public.mp_pode_mov(text, text, text, text, boolean), public.mp_tem(text), public.mp_operacao(text, text, text, text), public.mp_destinos(),
  public.mp_criar_acesso(text, text, text, boolean, text[], text[], text), public.mp_mudar_acesso(uuid, text, text, boolean, text[], text[], boolean),
  public.mp_nova_senha(uuid, text), public.mp_senha_trocada() to authenticated;

-- Primeiro acesso: quem já é Administrador ativo na Gestão de Lotes IATF entra como Administrador aqui
do $$ begin
  if to_regclass('public.gr_usuarios') is not null then
    insert into public.mp_usuarios (id, nome, login, papel, todos)
    select id, coalesce(nullif(nome, ''), login, email), coalesce(login, email), 'Administrador', true
      from public.gr_usuarios where perfil = 'Administrador' and ativo and not troca_senha
    on conflict do nothing;
  end if;
end $$;
