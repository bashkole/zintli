import { Alert } from 'react-native';

interface ConfirmDeleteOptions {
  title: string;
  message: string;
  itemName: string;
  consequences?: string;
  onConfirm: () => void | Promise<void>;
}

export const confirmDelete = ({
  title,
  message,
  itemName,
  consequences,
  onConfirm,
}: ConfirmDeleteOptions) => {
  const fullMessage = consequences 
    ? `${message}\n\n${consequences}\n\nThis action cannot be undone.`
    : `${message}\n\nThis action cannot be undone.`;

  Alert.alert(
    title,
    fullMessage,
    [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await onConfirm();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete. Please try again.');
          }
        },
      },
    ],
    { cancelable: true }
  );
};

