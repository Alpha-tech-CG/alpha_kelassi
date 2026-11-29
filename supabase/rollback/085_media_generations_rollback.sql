-- Retour arrière de la migration 085 (Studio vidéos/podcasts).
-- Supprime les demandes, fichiers référencés et le catalogue de voix, puis
-- remet les quotas dans l'état de la migration 057. Les fichiers déjà envoyés
-- sur S3 ne sont PAS supprimés par ce script.

drop table if exists public.media_generation_assets;
drop table if exists public.media_generation_jobs;
drop table if exists public.media_voices;

drop function if exists public.consume_usage_amount(uuid, text, text, integer, text, integer);

-- refund_usage d'origine (057) : rend toujours une unité.
create or replace function public.refund_usage(p_user_id uuid, p_type text, p_request_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_event public.usage_events;
begin
  select * into v_event from public.usage_events
   where user_id = p_user_id and usage_type = p_type and request_key = p_request_key
   for update;
  if not found or v_event.status <> 'consumed' then
    return jsonb_build_object('refunded', false);
  end if;

  update public.usage_counters
     set used = greatest(used - 1, 0), updated_at = now()
   where user_id = p_user_id and usage_type = p_type and period_key = v_event.period_key;
  update public.usage_events set status = 'refunded', updated_at = now() where id = v_event.id;
  return jsonb_build_object('refunded', true);
end;
$$;
revoke execute on function public.refund_usage(uuid, text, text) from public, anon, authenticated;
grant  execute on function public.refund_usage(uuid, text, text) to service_role;

delete from public.usage_counters where usage_type = 'media_credits';
delete from public.usage_events   where usage_type = 'media_credits';
alter table public.usage_events drop column if exists amount;

alter table public.usage_counters drop constraint if exists usage_counters_usage_type_check;
alter table public.usage_counters add constraint usage_counters_usage_type_check
  check (usage_type in ('ai_questions', 'tutor_corrections', 'priority_group_questions'));
