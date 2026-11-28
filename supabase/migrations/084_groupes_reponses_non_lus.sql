-- Migration 084 — Messagerie de groupe : réponses + messages non lus (28/11/2026)
--
-- • reply_to_id : répondre à un message (citation affichée au-dessus de la bulle).
-- • group_reads : où chaque élève s'est arrêté de lire, pour la pastille « non lus ».
-- • my_groups_overview() : la liste des discussions façon messagerie (dernier
--   message, heure, nombre de non lus) en une seule requête.
-- • mark_group_read(gid) : appelée à l'ouverture d'un groupe et à chaque message reçu.

alter table public.group_messages add column if not exists reply_to_id uuid
  references public.group_messages(id) on delete set null;
grant select (reply_to_id) on public.group_messages to authenticated;

create table if not exists public.group_reads (
  user_id      uuid not null references public.users(id) on delete cascade,
  group_id     uuid not null references public.study_groups(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (user_id, group_id)
);
alter table public.group_reads enable row level security;
drop policy if exists "group_reads: own" on public.group_reads;
create policy "group_reads: own" on public.group_reads for select to authenticated using (user_id = auth.uid());

create or replace function public.mark_group_read(p_group uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_group_member(p_group) then return; end if;
  insert into public.group_reads (user_id, group_id, last_read_at) values (auth.uid(), p_group, now())
  on conflict (user_id, group_id) do update set last_read_at = now();
end; $$;
revoke execute on function public.mark_group_read(uuid) from public, anon;
grant execute on function public.mark_group_read(uuid) to authenticated;

create or replace function public.my_groups_overview()
returns table (
  id uuid, name text, type group_type, created_by uuid, member_count bigint,
  last_kind text, last_content text, last_removed text, last_sender_id uuid, last_sender_name text,
  last_at timestamptz, unread bigint
)
language sql stable security definer set search_path = public, pg_temp as $$
  select g.id, g.name, g.type, g.created_by,
         (select count(*) from public.group_members x where x.group_id = g.id),
         lm.kind, left(lm.content, 120), lm.removed_reason, lm.sender_id, pp.full_name,
         coalesce(lm.created_at, gm.joined_at),
         (select count(*) from public.group_messages u
           where u.group_id = g.id and u.sender_id <> auth.uid()
             and u.created_at > coalesce(r.last_read_at, gm.joined_at))
    from public.group_members gm
    join public.study_groups g on g.id = gm.group_id
    left join public.group_reads r on r.group_id = g.id and r.user_id = auth.uid()
    left join lateral (
      select m.kind, m.content, m.removed_reason, m.sender_id, m.created_at
        from public.group_messages m where m.group_id = g.id
       order by m.created_at desc limit 1
    ) lm on true
    left join public.public_profiles pp on pp.id = lm.sender_id
   where gm.user_id = auth.uid()
   order by coalesce(lm.created_at, gm.joined_at) desc;
$$;
revoke execute on function public.my_groups_overview() from public, anon;
grant execute on function public.my_groups_overview() to authenticated;
