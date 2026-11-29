-- Retour arrière de la migration 088 (groupes v3, emploi du temps, notifications).

alter table public.correction_missions drop column if exists student_seen_at;

alter table public.users drop column if exists push_groups;
alter table public.users drop column if exists push_corrections;
drop function if exists public.unregister_push_token(text);
drop function if exists public.register_push_token(text, text);
drop table if exists public.push_tokens;

drop trigger if exists timetable_limit_trg on public.timetable_entries;
drop function if exists public.timetable_limit();
drop table if exists public.timetable_entries;

-- Liste des discussions sans la photo (version de la migration 084).
drop function if exists public.my_groups_overview();
create function public.my_groups_overview()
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

drop trigger if exists unpin_removed_message_trg on public.group_messages;
drop function if exists public.unpin_removed_message();
drop function if exists public.pin_group_message(uuid, boolean);
drop index if exists public.group_messages_pinned_idx;
alter table public.group_messages drop column if exists pinned_by;
alter table public.group_messages drop column if exists pinned_at;

alter table public.study_groups drop constraint if exists study_groups_description_len;
alter table public.study_groups drop column if exists description;
alter table public.study_groups drop column if exists photo_path;
