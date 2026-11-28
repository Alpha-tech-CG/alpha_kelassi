import { Share } from 'react-native'

/** Partage le code d'invitation d'un groupe (WhatsApp, SMS…). */
export async function shareGroupCode(name: string, code: string) {
  await Share.share({
    message: `Rejoins mon groupe de révision « ${name} » sur Cognix : ouvre Groupes, touche « Rejoindre avec un code » et tape ${code}`,
  }).catch(() => null)
}
