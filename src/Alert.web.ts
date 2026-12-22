import type { AlertButton } from 'react-native';

// React Native Web leaves Alert.alert empty. The app uses messages and two-way confirmations.
export const Alert = {
  alert(title: string, message: string, buttons: AlertButton[] = []) {
    const text = [title, message].join('\n\n');
    const action = buttons.find(button => button.style !== 'cancel');
    if (buttons.length <= 1) {
      window.alert(text);
      action?.onPress?.();
    } else if (window.confirm(text)) {
      action?.onPress?.();
    } else {
      buttons.find(button => button.style === 'cancel')?.onPress?.();
    }
  },
};
