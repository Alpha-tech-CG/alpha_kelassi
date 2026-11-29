import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import * as Notifications from 'expo-notifications'
import { supabase } from './supabase'
import { api } from './billing'

/**
 * Pastilles de l'accueil : messages de groupe non lus (icône Groupe) et
 * corrections prêtes pas encore ouvertes (icône Tuteur). Relues à chaque retour
 * sur l'écran, toutes les 45 s, et dès qu'une notification arrive.
 */
export interface Badges { groups: number; corrections: number }

export async function fetchBadges(): Promise<Badges> {
  const [groups, corrections] = await Promise.all([
    supabase.rpc('my_groups_overview').then(
      ({ data }) => ((data ?? []) as { unread?: number | string | null }[]).reduce((n, g) => n + (Number(g.unread) || 0), 0),
      () => 0,
    ),
    api<unknown>('/api/corrections').then((r) => (r.ok ? Number(r.json.unseen) || 0 : 0), () => 0),
  ])
  return { groups, corrections }
}

export function useBadges(): Badges {
  const [badges, setBadges] = useState<Badges>({ groups: 0, corrections: 0 })
  useFocusEffect(useCallback(() => {
    let active = true
    const load = () => { fetchBadges().then((b) => { if (active) setBadges(b) }).catch(() => null) }
    load()
    const timer = setInterval(load, 45_000)
    let sub: { remove: () => void } | null = null
    try { sub = Notifications.addNotificationReceivedListener(() => load()) } catch { /* module absent */ }
    return () => { active = false; clearInterval(timer); sub?.remove() }
  }, []))
  return badges
}

/** « 9+ » au-delà de 9, comme les messageries. */
export function badgeLabel(n: number): string {
  return n > 9 ? '9+' : String(n)
}
