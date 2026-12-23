import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type HealthWriter = {
  authorize(): Promise<'authorized' | 'denied' | 'unavailable' | 'signature' | 'error'>;
  save(id: string, startSeconds: number, endSeconds: number): Promise<boolean>;
};

export const appleHealth =
  Platform.OS === 'ios' ? requireOptionalNativeModule<HealthWriter>('PlusUltraHealth') : null;
