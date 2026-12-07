-- ============================================================================
-- BAILE DO CHEFE — correção da lista do admin e da portaria
-- Rode este arquivo INTEIRO no SQL Editor do Supabase (projeto
-- eafvuatpocqfmwkndkdj). Não apaga nada: só cria funções novas.
-- NÃO mexe nas funções que já funcionam: self_register_guest,
-- get_invite_by_token e process_checkin.
-- ============================================================================

-- Papel do usuário logado. O login do site guarda o papel em
-- app_metadata ou user_metadata (é assim que o /login e o middleware
-- decidem entre /admin e /portaria), então a função lê o JWT.
create or replace function caller_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    nullif(auth.jwt() -> 'app_metadata' ->> 'role', ''),
    nullif(auth.jwt() -> 'user_metadata' ->> 'role', ''),
    ''
  );
$$;

-- Lista completa de convidados para o admin e a portaria.
create or replace function admin_list_guests()
returns table(
  id uuid,
  full_name text,
  phone text,
  invite_token uuid,
  origin text,
  checked_in boolean,
  checked_in_at timestamptz,
  is_blocked boolean,
  created_at timestamptz
)
language plpgsql security definer set search_path = public as $$
begin
  if caller_role() not in ('ADMIN', 'STAFF') then
    raise exception 'FORBIDDEN';
  end if;
  return query
    select g.id, g.full_name::text, g.phone::text, g.invite_token,
           g.origin::text, g.checked_in, g.checked_in_at, g.is_blocked,
           g.created_at
    from guests g
    order by g.full_name asc;
end $$;

-- Cadastro manual de convidado (painel do anfitrião). Retorna o token do convite.
create or replace function admin_add_guest(p_full_name text, p_phone text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare tk uuid;
begin
  if caller_role() <> 'ADMIN' then raise exception 'FORBIDDEN'; end if;
  if length(trim(p_full_name)) < 3 then raise exception 'BAD_NAME'; end if;
  insert into guests(full_name, phone, origin)
  values (trim(p_full_name), nullif(trim(p_phone), ''), 'ADMIN')
  returning invite_token into tk;
  return tk;
end $$;

-- Excluir um convidado (painel do anfitrião).
create or replace function admin_delete_guest(p_guest_id uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if caller_role() <> 'ADMIN' then raise exception 'FORBIDDEN'; end if;
  delete from guests where id = p_guest_id;
  return found;
end $$;

-- Bloquear / desbloquear um convidado. Retorna o novo estado de bloqueio.
create or replace function admin_toggle_block(p_guest_id uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
declare nb boolean;
begin
  if caller_role() <> 'ADMIN' then raise exception 'FORBIDDEN'; end if;
  update guests set is_blocked = not is_blocked
  where id = p_guest_id
  returning is_blocked into nb;
  return nb;
end $$;

-- Ler as configurações do evento (palavra-chave e auto-cadastro).
create or replace function admin_get_settings()
returns table(party_passcode text, self_register_enabled boolean)
language plpgsql security definer set search_path = public as $$
begin
  if caller_role() <> 'ADMIN' then raise exception 'FORBIDDEN'; end if;
  return query
    select e.party_passcode::text, e.self_register_enabled
    from event_settings e where e.id = 1;
end $$;

-- Salvar as configurações do evento.
create or replace function admin_update_settings(p_passcode text, p_enabled boolean)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if caller_role() <> 'ADMIN' then raise exception 'FORBIDDEN'; end if;
  update event_settings
  set party_passcode = upper(trim(p_passcode)),
      self_register_enabled = p_enabled,
      updated_at = now()
  where id = 1;
end $$;

-- Somente usuários logados (ADMIN/STAFF) podem chamar essas funções.
-- Anônimos não conseguem ler a lista de convidados por aqui.
revoke all on function
  admin_list_guests, admin_add_guest, admin_delete_guest,
  admin_toggle_block, admin_get_settings, admin_update_settings,
  caller_role
from public, anon;
grant execute on function
  admin_list_guests, admin_add_guest, admin_delete_guest,
  admin_toggle_block, admin_get_settings, admin_update_settings
to authenticated;

-- Limpeza do convidado de teste criado no diagnóstico.
delete from guests where full_name = 'TESTE MUSE';
