import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AIStylistScreen from './components/AIStylistScreen';
import WardrobeScreen from './components/WardrobeScreen';
import CommunitiesScreen from './components/CommunitiesScreen';
import CommunityScreen from './components/CommunityScreen';
import SavedOutfitsScreen from './components/SavedOutfitsScreen';
import ProfileScreen from './components/ProfileScreen';
import AuthScreen from './components/AuthScreen';
import CreateOutfitScreen from './components/CreateOutfitScreen';

// Token cache for secure storage
const tokenCache = {
  async getToken(key) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (err) {
      console.error('Error getting token:', err);
      return null;
    }
  },
  async saveToken(key, value) {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (err) {
      console.error('Error saving token:', err);
    }
  },
};

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

// Main app component that checks auth state
function AppContent() {
  const { isSignedIn } = useAuth();
  const [activeScreen, setActiveScreen] = useState('home');

  const renderScreen = () => {
    const screen = typeof activeScreen === 'object' ? activeScreen.screen : activeScreen;
    const data = typeof activeScreen === 'object' ? activeScreen.data : null;

    switch (screen) {
      case 'wardrobe':
        return <WardrobeScreen onNavigate={setActiveScreen} />;
      case 'create-outfit':
        return (
          <CreateOutfitScreen
            onNavigate={setActiveScreen}
            onBack={() => setActiveScreen('wardrobe')}
          />
        );
      case 'communities':
        return <CommunitiesScreen onNavigate={setActiveScreen} />;
      case 'community':
        return <CommunityScreen community={data} onNavigate={setActiveScreen} />;
      case 'saved-outfits':
        return <SavedOutfitsScreen onNavigate={setActiveScreen} />;
      case 'profile':
        return <ProfileScreen onNavigate={setActiveScreen} />;
      case 'home':
      default:
        return <AIStylistScreen onNavigate={setActiveScreen} />;
    }
  };

  return (
    <View style={styles.container}>
      {isSignedIn ? renderScreen() : <AuthScreen />}
      <StatusBar style="light" />
    </View>
  );
}

export default function App() {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!publishableKey) {
    throw new Error('Missing Clerk Publishable Key. Please set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in your .env file');
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
        <AppContent />
      </ClerkProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
