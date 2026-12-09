/** Version web : le fichier est simplement téléchargé par le navigateur. */
export async function shareGeneratedFile(
  name: string,
  mimeType: string,
  content: string | Uint8Array,
): Promise<void> {
  const blob = new Blob([content as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
