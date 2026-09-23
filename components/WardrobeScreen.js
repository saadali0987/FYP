import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import Header from './Header';
import BottomNavBar from './BottomNavBar';
import WardrobeItem from './WardrobeItem';

const BACKEND_API_URL = process.env.EXPO_PUBLIC_BACKEND_API_URL_GET_WARDROBE
const BACKEND_API_UPLOAD_URL = `http://192.168.100.37:3000/upload`;

const WardrobeScreen = ({ onNavigate }) => {
  const { user } = useUser();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [wardrobeItems, setWardrobeItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const categories = ['All', 'Upperwear', 'Lowerwear', 'Bottomwear', 'Footwear'];

  useEffect(() => {
    const fetchWardrobeItems = async () => {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const url = `${BACKEND_API_URL}?user_id=123e4567-e89b-12d3-a456-426614174000`;
        const response = await fetch(url, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        const items = [];
        if (data.categories) {
          const categoryMap = {
            upperwear: 'Upperwear',
            lowerwear: 'Lowerwear',
            bottomwear: 'Bottomwear',
            shoes: 'Footwear'
          };

          Object.entries(data.categories).forEach(([categoryKey, categoryItems]) => {
            if (Array.isArray(categoryItems)) {
              categoryItems.forEach((item) => {
                items.push({
                  id: item.id,
                  name: item.name || `${categoryKey} item`,
                  image: item.image_url ? { uri: item.image_url } : require('../assets/blazer.avif'),
                  category: categoryMap[categoryKey] || 'Accessories',
                  tags: item.tags || [],
                  description: item.description || '',
                });
              });
            }
          });
        }

        setWardrobeItems(items);
      } catch (err) {
        console.error('Wardrobe fetch error:', err);
        setError(err.message || 'Failed to load wardrobe');
      } finally {
        setIsLoading(false);
      }
    };

    fetchWardrobeItems();
  }, [user?.id]);

  const requestImagePickerPermission = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Sorry, we need camera roll permissions to upload images!');
        return false;
      }
    }
    return true;
  };

  const pickImage = async () => {
    const hasPermission = await requestImagePickerPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets) {
        setIsUploading(true);

        for (const asset of result.assets) {
          try {
            const formData = new FormData();
            formData.append('file', {
              uri: asset.uri,
              type: 'image/jpeg',
              name: asset.uri.split('/').pop() || `image_${Date.now()}.jpg`,
            });
            formData.append('user_id', '123e4567-e89b-12d3-a456-426614174000');

            const uploadResponse = await fetch(BACKEND_API_UPLOAD_URL, {
              method: 'POST',
              body: formData,
            });

            if (!uploadResponse.ok) {
              throw new Error(`Upload failed: ${uploadResponse.status}`);
            }

            const uploadedItem = await uploadResponse.json();

            const newItem = {
              id: uploadedItem.id || Date.now().toString(),
              name: uploadedItem.name || 'New Item',
              image: uploadedItem.image_url ? { uri: uploadedItem.image_url } : { uri: asset.uri },
              category: uploadedItem.category || 'Upperwear',
              tags: uploadedItem.tags || [],
              description: uploadedItem.description || '',
            };

            setWardrobeItems((prevItems) => [...prevItems, newItem]);
          } catch (itemError) {
            console.error('Error uploading individual image:', itemError);
            Alert.alert('Upload Error', `Failed to upload one image: ${itemError.message}`);
          }
        }

        Alert.alert('Success', `${result.assets.length} item(s) uploaded to wardrobe!`);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick images');
      console.error('Image picker error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const filteredItems =
    selectedCategory === 'All'
      ? wardrobeItems
      : wardrobeItems.filter((item) => item.category === selectedCategory);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Header />
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#111" />
          <Text style={styles.loadingText}>Curating your wardrobe...</Text>
        </View>
        <BottomNavBar activeTab="wardrobe" onNavigate={onNavigate} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Header />
        <View style={styles.centerContent}>
          <Ionicons name="alert-circle-outline" size={48} color="#DC143C" style={{ marginBottom: 16 }} />
          <Text style={styles.errorText}>Failed to load wardrobe</Text>
          <Text style={styles.errorSubtext}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setIsLoading(true);
              setError(null);
            }}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
        <BottomNavBar activeTab="wardrobe" onNavigate={onNavigate} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.headerSection}>
          <Text style={styles.mainTitle}>Wardrobe</Text>
          <Text style={styles.sectionSubtitle}>Your personalized digital closet.</Text>
        </View>

        {/* Add Items Card Section */}
        <View style={styles.addItemsSection}>
          <TouchableOpacity 
            style={styles.uploadCardContainer}
            activeOpacity={0.9}
            onPress={!isUploading ? pickImage : null}
          >
            <View style={styles.uploadCardContent}>
               <View style={styles.uploadIconContainer}>
                   {isUploading ? (
                     <ActivityIndicator size="small" color="#DC143C" />
                   ) : (
                     <Ionicons name="camera-outline" size={24} color="#111" />
                   )}
               </View>
               <View style={styles.uploadTextContent}>
                 <Text style={styles.uploadCardTitle}>Add New Item</Text>
                 <Text style={styles.uploadCardDescription}>Capture or upload photos</Text>
               </View>
               <Ionicons name="add-circle" size={32} color="#111" />
            </View>
          </TouchableOpacity>

          {/* Create Outfit Card */}
          <TouchableOpacity
            style={styles.createOutfitCard}
            activeOpacity={0.9}
            onPress={() => onNavigate('create-outfit')}
          >
            <View style={styles.uploadCardContent}>
              <View style={[styles.uploadIconContainer, styles.createOutfitIconBg]}>
                <Ionicons name="color-wand-outline" size={24} color="#FFFFFF" />
              </View>
              <View style={styles.uploadTextContent}>
                <Text style={[styles.uploadCardTitle, { color: '#FFFFFF' }]}>Create Outfit</Text>
                <Text style={[styles.uploadCardDescription, { color: 'rgba(255,255,255,0.75)' }]}>Mix & match from your wardrobe</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color="rgba(255,255,255,0.8)" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Category Filters */}
        <View style={styles.categorySection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  selectedCategory === category && styles.categoryButtonActive,
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text
                  style={[
                    styles.categoryButtonText,
                    selectedCategory === category && styles.categoryButtonTextActive,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.itemsHeaderSection}>
          <Text style={styles.itemsCountText}>{filteredItems.length} {filteredItems.length === 1 ? 'Item' : 'Items'}</Text>
        </View>

        {/* Wardrobe Items Grid */}
        {filteredItems.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="shirt-outline" size={64} color="#D0D0D0" style={styles.emptyStateIcon} />
            <Text style={styles.emptyStateText}>Your closet is empty</Text>
            <Text style={styles.emptyStateSubtext}>
              {selectedCategory === 'All' 
                ? 'Time to start building your digital wardrobe.' 
                : `No items found in ${selectedCategory}.`}
            </Text>
            <TouchableOpacity 
              style={styles.emptyStateButton}
              onPress={pickImage}
            >
              <Text style={styles.emptyStateButtonText}>Add First Item</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.itemsGrid}>
            {filteredItems.map((item) => (
              <WardrobeItem key={item.id} item={item} />
            ))}
          </View>
        )}
      </ScrollView>

      <BottomNavBar activeTab="wardrobe" onNavigate={onNavigate} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFC', // Consistent sleek background
  },
  content: {
    flex: 1,
  },
  
  // Header Section
  headerSection: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: 'transparent',
  },
  mainTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: '#111',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 15,
    color: '#666',
    fontWeight: '400',
    letterSpacing: 0.2,
  },

  // Premium Add Items Card
  addItemsSection: {
    paddingHorizontal: 24,
    marginBottom: 28,
  },
  uploadCardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    marginBottom: 12,
  },
  createOutfitCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 5,
  },
  createOutfitIconBg: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  uploadCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  uploadIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F5F5F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadTextContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  uploadCardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  uploadCardDescription: {
    fontSize: 13,
    color: '#777',
    fontWeight: '400',
  },

  // Category Pills
  categorySection: {
    marginBottom: 20,
  },
  categoryScroll: {
    paddingHorizontal: 24,
    paddingVertical: 4,
  },
  categoryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  categoryButtonActive: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  categoryButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  categoryButtonTextActive: {
    color: '#FFFFFF',
  },

  // Items Header
  itemsHeaderSection: {
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  itemsCountText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  // Grid
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 24,
    paddingBottom: 100,
    justifyContent: 'space-between',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 30,
  },
  emptyStateIcon: {
    marginBottom: 20,
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  emptyStateButton: {
    backgroundColor: '#111',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 24,
  },
  emptyStateButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },

  // Loading & Error States
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  errorText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 15,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 22,
  },
  retryButton: {
    backgroundColor: '#111',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 24,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});

export default WardrobeScreen;
