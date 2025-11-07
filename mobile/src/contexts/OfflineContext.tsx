import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import NetInfo from '@react-native-community/netinfo';

interface OfflineContextType {
  isOffline: boolean;
  pendingChanges: number;
}

const OfflineContext = createContext<OfflineContextType>({
  isOffline: false,
  pendingChanges: 0,
});

export const useOffline = () => useContext(OfflineContext);

export const OfflineProvider = ({ children }: { children: ReactNode }) => {
  const [isOffline, setIsOffline] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(0);

  useEffect(() => {
    // Subscribe to network state updates
    const unsubscribe = NetInfo.addEventListener(state => {
      const offline = !state.isConnected;
      setIsOffline(offline);
      console.log('📶 Network status:', offline ? 'OFFLINE' : 'ONLINE');
    });

    // Check initial state
    NetInfo.fetch().then(state => {
      setIsOffline(!state.isConnected);
    });

    return () => unsubscribe();
  }, []);

  return (
    <OfflineContext.Provider value={{ isOffline, pendingChanges }}>
      {children}
    </OfflineContext.Provider>
  );
};

