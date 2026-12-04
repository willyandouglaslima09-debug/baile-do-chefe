-- Rode no SQL Editor do Supabase.
create table event_settings(
 id int primary key default 1 check(id=1),
 event_title varchar(150) not null default 'BAILE DO CHEFE',
 event_subtitle varchar(150) default 'PAREDÃO DE SOM',
 event_date timestamptz not null default '2026-12-09 21:00:00-03',
 location_name varchar(200) not null default 'Rancho Sonho Realizado',
 contact_phone varchar(30) default '63 99951-5979',
 maps_url text,
 self_register_enabled boolean default true,
 party_passcode varchar(50) not null default 'CHEFE2026',
 updated_at timestamptz default now());
create table guests(
 id uuid primary key default gen_random_uuid(),
 full_name varchar(150) not null, phone varchar(30),
 invite_token uuid unique not null default gen_random_uuid(),
 origin varchar(20) default 'ADMIN',
 checked_in boolean default false, checked_in_at timestamptz,
 is_blocked boolean default false, created_at timestamptz default now());
create table checkin_logs(
 id uuid primary key default gen_random_uuid(),
 guest_id uuid references guests(id) on delete set null,
 scanned_token varchar(100) not null, status varchar(30) not null,
 scanned_at timestamptz default now());
insert into event_settings(id) values(1) on conflict do nothing;

-- Perfis: crie 2 usuários em Auth e insira o papel de cada um.
create table profiles(id uuid primary key references auth.users on delete cascade, role text not null check(role in('ADMIN','STAFF')));
create function my_role() returns text language sql stable security definer set search_path=public as $$ select role from profiles where id=auth.uid() $$;

alter table event_settings enable row level security;
alter table guests enable row level security;
alter table checkin_logs enable row level security;
alter table profiles enable row level security;
create policy "me" on profiles for select using(id=auth.uid());
create policy "admin settings" on event_settings for all using(my_role()='ADMIN') with check(my_role()='ADMIN');
create policy "admin guests" on guests for all using(my_role()='ADMIN') with check(my_role()='ADMIN');
create policy "admin logs" on checkin_logs for select using(my_role()='ADMIN');
-- Convidado (anon) e staff só usam as funções abaixo, nunca as tabelas.

create function get_invite(t uuid) returns json language sql security definer set search_path=public as $$
 select json_build_object('name',g.full_name,'blocked',g.is_blocked,'title',e.event_title,'subtitle',e.event_subtitle,
  'date',e.event_date,'location',e.location_name,'phone',e.contact_phone,'maps',e.maps_url)
 from guests g, event_settings e where g.invite_token=t $$;

create function self_register(p_pass text,p_name text,p_phone text) returns uuid language plpgsql security definer set search_path=public as $$
declare e event_settings; tk uuid; begin
 select * into e from event_settings where id=1;
 if not e.self_register_enabled then raise exception 'DISABLED'; end if;
 if upper(trim(p_pass))<>upper(e.party_passcode) then raise exception 'BAD_PASSCODE'; end if;
 if length(trim(p_name))<3 then raise exception 'BAD_NAME'; end if;
 insert into guests(full_name,phone,origin) values(trim(p_name),p_phone,'SELF') returning invite_token into tk;
 return tk; end $$;

create function staff_list() returns table(invite_token uuid,full_name text,checked_in boolean,checked_in_at timestamptz,is_blocked boolean)
language sql security definer set search_path=public as $$
 select invite_token,full_name::text,checked_in,checked_in_at,is_blocked from guests where my_role() in('ADMIN','STAFF') $$;

-- RN04: atualização atômica. p_at = horário real da leitura (útil no modo offline).
create function checkin(p_token uuid,p_at timestamptz default now(),p_manual boolean default false) returns json
language plpgsql security definer set search_path=public as $$
declare g guests; st text; begin
 if my_role() not in('ADMIN','STAFF') then raise exception 'FORBIDDEN'; end if;
 select * into g from guests where invite_token=p_token;
 if not found then st:='INVALID';
 elsif g.is_blocked then st:='BLOCKED';
 else
  update guests set checked_in=true,checked_in_at=p_at where invite_token=p_token and checked_in=false returning * into g;
  if found then st:=case when p_manual then 'MANUAL' else 'SUCCESS' end;
  else select * into g from guests where invite_token=p_token; st:='ALREADY_USED'; end if;
 end if;
 insert into checkin_logs(guest_id,scanned_token,status,scanned_at) values(g.id,p_token::text,st,p_at);
 return json_build_object('status',st,'at',g.checked_in_at); end $$;
revoke all on function staff_list,checkin from public,anon;
grant execute on function get_invite,self_register to anon,authenticated;
grant execute on function staff_list,checkin to authenticated;
