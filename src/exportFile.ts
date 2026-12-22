import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
export async function exportFile(bytes: Uint8Array, name: string) {
  if (!(await Sharing.isAvailableAsync())) throw Error('Partage indisponible');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(bytes);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    UTI: 'org.openxmlformats.spreadsheetml.sheet',
    dialogTitle: 'Exporter les performances',
  });
}
