-- Fluxo: sincronização entre aparelhos (Supabase)
-- Cole tudo no SQL Editor do Supabase e clique em "Run".

create table if not exists fluxo (
  code text primary key check (length(code) >= 20),
  data jsonb not null,
  updated_at timestamptz default now()
);

-- Ninguém lê a tabela diretamente: só quem souber o código secreto, pelas funções abaixo.
alter table fluxo enable row level security;

create or replace function get_fluxo(p_code text)
returns jsonb language sql security definer set search_path = public as $$
  select data from fluxo where code = p_code
$$;

create or replace function put_fluxo(p_code text, p_data jsonb)
returns void language sql security definer set search_path = public as $$
  insert into fluxo(code, data) values (p_code, p_data)
  on conflict (code) do update set data = excluded.data, updated_at = now()
$$;

grant execute on function get_fluxo(text) to anon;
grant execute on function put_fluxo(text, jsonb) to anon;
