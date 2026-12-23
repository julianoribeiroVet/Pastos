-- Peso médio (kg) de cada categoria, digitado no cadastro. A UA por cabeça passa a ser peso ÷ 450.
alter table public.mp_categorias add column if not exists peso numeric check (peso is null or (peso > 0 and peso < 3000));

-- Mantém peso e UA sempre de acordo, inclusive se um aparelho com versão antiga mudar só a UA
create or replace function public.mp_categoria_peso()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.peso is not null and (tg_op = 'INSERT' or new.peso is distinct from old.peso) then new.ua := round(new.peso / 450, 6);
  elsif tg_op = 'UPDATE' and new.ua is distinct from old.ua then new.peso := round(new.ua * 450, 1);
  elsif new.peso is null then new.peso := round(new.ua * 450, 1);
  end if;
  return new;
end $$;
revoke all on function public.mp_categoria_peso() from public, anon, authenticated;
create or replace trigger peso before insert or update on public.mp_categorias for each row execute function public.mp_categoria_peso();

-- Categorias atuais: peso equivalente à UA que já tinham (o resultado das contas não muda)
update public.mp_categorias set peso = round(ua * 450, 1) where peso is null and not excluido;
