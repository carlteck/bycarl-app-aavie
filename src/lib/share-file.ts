import { File, Paths } from 'expo-file-system';

/**
 * Enregistre un fichier produit sur l'appareil puis ouvre la feuille de partage du système
 * (e-mail, messagerie, Fichiers…). Rien ne part vers un serveur AAVIE. Le fichier est écrit dans
 * le cache : le système peut le supprimer, ce qui convient à un export ponctuel.
 */
export async function shareGeneratedFile(
  name: string,
  mimeType: string,
  content: string | Uint8Array,
): Promise<void> {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  const Sharing = await import('expo-sharing');
  if (!(await Sharing.isAvailableAsync()))
    throw new Error(
      'Le partage de fichiers n’est pas disponible sur cet appareil.',
    );
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}
