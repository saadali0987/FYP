import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Share,
  Image,
  Animated,
} from 'react-native';
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Header from './Header';
import BottomNavBar from './BottomNavBar';

const OutfitCard = ({ outfit, onShare, onDelete }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
      friction: 8,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 8,
    }).start();
  };

  return (
    <Animated.View
      style={[
        styles.outfitCard,
        { transform: [{ scale: scaleAnim }] }
      ]}
    >
      <TouchableOpacity
        style={styles.cardGradient}
        activeOpacity={1}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <LinearGradient
          colors={['#FFFFFF', '#FAFBFC']}
          style={styles.gradientBackground}
        >
          <View style={styles.cardHeader}>
            <View style={styles.titleSection}>
              <Text style={styles.outfitName} numberOfLines={2}>
                {outfit.name || 'Unnamed Outfit'}
              </Text>
              <View style={styles.dateBadge}>
                <Ionicons name="calendar-outline" size={12} color="#666" />
                <Text style={styles.outfitDate}>
                  {new Date(outfit.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                  })}
                </Text>
              </View>
            </View>
            <View style={styles.actionButtons}>
              <TouchableOpacity
                onPress={() => onShare(outfit)}
                style={styles.iconButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="share-outline" size={20} color="#666" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onDelete(outfit.id)}
                style={[styles.iconButton, styles.deleteIconButton]}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="trash-outline" size={18} color="#FF6B6B" />
              </TouchableOpacity>
            </View>
          </View>

        

          <View style={styles.itemsGallery}>
            {outfit.items?.slice(0, 4).map((item, idx) => (
              <View
                key={`${item.id}-${idx}`}
                style={[
                  styles.itemCard,
                  idx === 0 && styles.itemCardPrimary,
                  idx === 1 && styles.itemCardSecondary,
                  idx === 2 && styles.itemCardTertiary,
                  idx === 3 && styles.itemCardQuaternary,
                ]}
              >
                <Image
                  source={
                    item.image_url
                      ? { uri: item.image_url }
                      : require('../assets/blazer.avif')
                  }
                  style={styles.itemImage}
                  resizeMode="cover"
                />
                <View style={styles.itemOverlay}>
                  <Text style={styles.itemCategory} numberOfLines={1}>
                    {item.category}
                  </Text>
                  <Text style={styles.itemName} numberOfLines={2}>
                    {item.name}
                  </Text>
                </View>
              </View>
            ))}
            {outfit.items?.length > 4 && (
              <View style={styles.moreItemsBadge}>
                <Text style={styles.moreItemsText}>+{outfit.items.length - 4}</Text>
              </View>
            )}
          </View>

          {typeof outfit.total_score === 'number' && (
            <View style={styles.scoreContainer}>
              <View style={styles.scoreBar}>
                <View
                  style={[
                    styles.scoreFill,
                    { width: `${Math.min(outfit.total_score * 100, 100)}%` }
                  ]}
                />
              </View>
              <Text style={styles.scoreText}>
                {Math.round(outfit.total_score * 100)}% match
              </Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const BACKEND_API_URL = 'http://192.168.100.37:3000/outfits'

const SavedOutfitsScreen = ({ onNavigate }) => {
  const { user, getToken } = useUser();
  const [outfits, setOutfits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [nextCursor, setNextCursor] = useState(null);

  useEffect(() => {
    fetchSavedOutfits();
  }, []);

  const fetchSavedOutfits = async (cursor = null) => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      setError(null);

      const token = "123e4567-e89b-12d3-a456-426614174000";
      const url = new URL(`${BACKEND_API_URL}`);
      if (cursor) url.searchParams.set('cursor', cursor);

      const response = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ userId: token }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      console.log('Fetched outfits:', data);
      setOutfits(prev => cursor ? [...prev, ...data.outfits] : data.outfits);
      setNextCursor(data.nextCursor);
    } catch (err) {
      console.error('Fetch saved outfits error:', err);
      setError('Failed to load saved outfits');
    } finally {
      setIsLoading(false);
    }
  };

  const shareOutfit = async (outfit) => {
    try {
      const itemsList = outfit.items
        ?.map((i) => `• ${i.category}: ${i.name}`)
        .join('\n') || '';

      const message = `Check out my saved outfit: ${outfit.name}\n\n${itemsList}\n\nSuggested for: ${outfit.query}`;

      await Share.share({
        message,
        title: 'Saved Outfit',
      });
    } catch (err) {
      console.error('Share error:', err);
    }
  };

  const deleteOutfit = async (outfitId) => {
    Alert.alert(
      'Delete Outfit',
      'Are you sure you want to delete this saved outfit?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await getToken();
              const response = await fetch(`${BACKEND_API_URL}/outfits/${outfitId}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              });

              if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
              }

              setOutfits(prev => prev.filter(o => o.id !== outfitId));
            } catch (err) {
              console.error('Delete outfit error:', err);
              Alert.alert('Error', 'Failed to delete outfit');
            }
          },
        },
      ]
    );
  };



  return (
    <View style={styles.container}>
      <Header />

      <View style={styles.content}>
        <Text style={styles.title}>Saved Outfits</Text>

        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => fetchSavedOutfits()}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isLoading && outfits.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#DC143C" />
            <Text style={styles.loadingText}>Loading saved outfits...</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {outfits.length === 0 ? (
              <EmptyState />
            ) : (
              outfits.map((outfit) => (
                <OutfitCard
                  key={outfit.id}
                  outfit={outfit}
                  onShare={shareOutfit}
                  onDelete={deleteOutfit}
                />
              ))
            )}

            {!!nextCursor && (
              <TouchableOpacity
                style={styles.loadMoreButton}
                onPress={() => fetchSavedOutfits(nextCursor)}
              >
                <Text style={styles.loadMoreText}>Load More</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        )}
      </View>

      <BottomNavBar activeTab="saved-outfits" onNavigate={onNavigate} />
    </View>
  );
};

const EmptyState = () => (
  <View style={styles.emptyContainer}>
    <View style={styles.emptyIcon}>
      <Ionicons name="heart-outline" size={32} color="#DC143C" />
    </View>
    <Text style={styles.emptyText}>No saved outfits yet</Text>
    <Text style={styles.emptySubtext}>
      Save outfits from the AI Stylist to see them here
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFBFC',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1A1A1A',
    marginTop: 24,
    marginBottom: 24,
    letterSpacing: -1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },

  // Card Styles
  outfitCard: {
    marginBottom: 18,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  cardGradient: {
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  gradientBackground: {
    flex: 1,
  },

  // Header Section
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  titleSection: {
    flex: 1,
    marginRight: 12,
  },
  outfitName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
    lineHeight: 24,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
   
    paddingVertical: 4,
    borderRadius: 12,
  },
  outfitDate: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteIconButton: {
    backgroundColor: '#FFF5F5',
  },

  // Occasion Section
  occasionContainer: {
    marginBottom: 20,
  },
  occasionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFF0F5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFE8F0',
  },
  occasionText: {
    fontSize: 14,
    color: '#DC143C',
    marginLeft: 6,
    fontWeight: '600',
  },

  // Items Gallery
  itemsGallery: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
    gap: 8,
  },
  itemCard: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 8,
  },
  itemCardPrimary: {},
  itemCardSecondary: {},
  itemCardTertiary: {},
  itemCardQuaternary: {},
  itemImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F5F5F5',
  },
  itemOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 8,
  },
  itemCategory: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  itemName: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '500',
    lineHeight: 14,
  },
  moreItemsBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(220, 20, 60, 0.9)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 32,
    alignItems: 'center',
  },
  moreItemsText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // Score Section
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scoreBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#F0F0F0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  scoreFill: {
    height: '100%',
    backgroundColor: '#DC143C',
    borderRadius: 2,
  },
  scoreText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },

  // Loading and Error States
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  errorContainer: {
    backgroundColor: '#FFF5F5',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFE8E8',
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 16,
    marginBottom: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#DC143C',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowColor: '#DC143C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 20,
    color: '#666',
    marginBottom: 8,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },

  // Load More
  loadMoreButton: {
    backgroundColor: '#DC143C',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 40,
    shadowColor: '#DC143C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  loadMoreText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default SavedOutfitsScreen;