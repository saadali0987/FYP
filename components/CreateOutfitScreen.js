import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@clerk/clerk-expo';

const { width } = Dimensions.get('window');

const BACKEND_API_WARDROBE = process.env.EXPO_PUBLIC_BACKEND_API_URL_GET_WARDROBE;
const BACKEND_API_SAVE = 'http://192.168.100.37:3000/outfits/save';

const CATEGORIES = ['Upperwear', 'Lowerwear', 'Bottomwear', 'Footwear'];
const CATEGORY_ICONS = {
  Upperwear: 'shirt-outline',
  Lowerwear: 'body-outline',
  Bottomwear: 'cut-outline',
  Footwear: 'footsteps-outline',
};
const CATEGORY_LABELS = {
  Upperwear: 'Top',
  Lowerwear: 'Mid Layer',
  Bottomwear: 'Bottom',
  Footwear: 'Shoes',
};

// ─── Wardrobe Item Picker ──────────────────────────────────────────────────────
const ItemPickerModal = ({ visible, category, items, onSelect, onClose }) => {
  const filteredItems = items.filter((i) => i.category === category);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={ms.overlay}>
        <TouchableOpacity style={{ flex: 1 }} onPress={onClose} activeOpacity={1} />
        <View style={ms.sheet}>
          <View style={ms.handle} />
          <Text style={ms.sheetTitle}>Choose {CATEGORY_LABELS[category] || category}</Text>
          <Text style={ms.sheetSubtitle}>{filteredItems.length} items available</Text>
          {filteredItems.length === 0 ? (
            <View style={ms.emptyPicker}>
              <Ionicons name="shirt-outline" size={48} color="#D1D5DB" />
              <Text style={ms.emptyPickerText}>No {category} items in wardrobe</Text>
            </View>
          ) : (
            <FlatList
              data={filteredItems}
              keyExtractor={(i) => i.id?.toString()}
              numColumns={3}
              contentContainerStyle={ms.grid}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={ms.gridItem}
                  activeOpacity={0.8}
                  onPress={() => onSelect(item)}
                >
                  <Image
                    source={item.image}
                    style={ms.gridImage}
                    resizeMode="cover"
                  />
                  <Text style={ms.gridLabel} numberOfLines={1}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

// ─── Slot Card ────────────────────────────────────────────────────────────────
const SlotCard = ({ category, selectedItem, onPress, onRemove, index }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const hasItem = !!selectedItem;

  const onPressIn = () => Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true, friction: 8 }).start();
  const onPressOut = () => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  return (
    <Animated.View style={[styles.slotCard, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.slotTouchable}
      >
        {hasItem ? (
          <>
            <Image source={selectedItem.image} style={styles.slotImage} resizeMode="cover" />
            <View style={styles.slotOverlay}>
              <View style={styles.slotBadge}>
                <Text style={styles.slotBadgeText}>{CATEGORY_LABELS[category]}</Text>
              </View>
              <TouchableOpacity style={styles.slotRemove} onPress={onRemove}>
                <Ionicons name="close-circle" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.slotItemInfo}>
              <Text style={styles.slotItemName} numberOfLines={1}>{selectedItem.name}</Text>
              <Text style={styles.slotItemCategory}>{selectedItem.category}</Text>
            </View>
          </>
        ) : (
          <View style={styles.slotEmpty}>
            <View style={styles.slotEmptyIcon}>
              <Ionicons name={CATEGORY_ICONS[category]} size={26} color="#9CA3AF" />
            </View>
            <Text style={styles.slotEmptyLabel}>{CATEGORY_LABELS[category]}</Text>
            <Text style={styles.slotEmptyHint}>Tap to add</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────
const CreateOutfitScreen = ({ onNavigate, onBack }) => {
  const { user } = useUser();

  const [wardrobeItems, setWardrobeItems] = useState([]);
  const [isLoadingWardrobe, setIsLoadingWardrobe] = useState(true);

  const [selectedItems, setSelectedItems] = useState({
    Upperwear: null,
    Lowerwear: null,
    Bottomwear: null,
    Footwear: null,
  });

  const [pickerCategory, setPickerCategory] = useState(null);
  const [pickerVisible, setPickerVisible] = useState(false);

  const [outfitName, setOutfitName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Fade-in animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, []);

  // Load wardrobe
  useEffect(() => {
    const fetchWardrobe = async () => {
      try {
        const url = `${BACKEND_API_WARDROBE}?user_id=123e4567-e89b-12d3-a456-426614174000`;
        const response = await fetch(url, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
        if (!response.ok) throw new Error(`API error: ${response.status}`);
        const data = await response.json();

        const items = [];
        const categoryMap = { upperwear: 'Upperwear', lowerwear: 'Lowerwear', bottomwear: 'Bottomwear', shoes: 'Footwear' };
        if (data.categories) {
          Object.entries(data.categories).forEach(([key, catItems]) => {
            if (Array.isArray(catItems)) {
              catItems.forEach((item) =>
                items.push({
                  id: item.id,
                  name: item.name || `${key} item`,
                  image: item.image_url ? { uri: item.image_url } : require('../assets/blazer.avif'),
                  category: categoryMap[key] || 'Accessories',
                  description: item.description || '',
                  image_url: item.image_url || null,
                })
              );
            }
          });
        }
        setWardrobeItems(items);
      } catch (err) {
        console.error('Wardrobe fetch error:', err);
        Alert.alert('Error', 'Failed to load wardrobe items');
      } finally {
        setIsLoadingWardrobe(false);
      }
    };
    fetchWardrobe();
  }, []);

  const openPicker = (category) => {
    setPickerCategory(category);
    setPickerVisible(true);
  };

  const handleSelectItem = (item) => {
    setSelectedItems((prev) => ({ ...prev, [pickerCategory]: item }));
    setPickerVisible(false);
  };

  const handleRemoveItem = (category) => {
    setSelectedItems((prev) => ({ ...prev, [category]: null }));
  };

  const selectedCount = Object.values(selectedItems).filter(Boolean).length;
  const canSave = selectedCount >= 1 && outfitName.trim().length > 0;

  const saveOutfit = async () => {
    if (!canSave || isSaving) return;
    setIsSaving(true);
    try {
      const token = '123e4567-e89b-12d3-a456-426614174000';
      const items = Object.entries(selectedItems)
        .filter(([, item]) => item !== null)
        .map(([cat, item]) => ({
          id: item.id,
          name: item.name,
          description: item.description || item.name,
          image_url: item.image_url || null,
          category: item.category,
          similarity: 1,
        }));

      const response = await fetch(BACKEND_API_SAVE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          user_id: token,
          name: outfitName.trim(),
          items,
          total_score: 0,
          query: 'Manually created outfit',
        }),
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);

      Alert.alert('Outfit Saved! ✨', `"${outfitName.trim()}" has been added to your collection.`, [
        { text: 'View Outfits', onPress: () => onNavigate('saved-outfits') },
        { text: 'Create Another', onPress: () => { setSelectedItems({ Upperwear: null, Lowerwear: null, Bottomwear: null, Footwear: null }); setOutfitName(''); } },
      ]);
    } catch (err) {
      console.error('Save outfit error:', err);
      Alert.alert('Error', 'Failed to save outfit. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Create Outfit</Text>
          <Text style={styles.headerSubtitle}>{selectedCount} of 4 items selected</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {isLoadingWardrobe ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#111827" />
          <Text style={styles.loaderText}>Loading your wardrobe...</Text>
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          {/* Outfit Name Input */}
          <View style={styles.nameSection}>
            <Text style={styles.sectionLabel}>Outfit Name</Text>
            <TextInput
              style={styles.nameInput}
              placeholder="e.g. Casual Monday, Date Night..."
              placeholderTextColor="#9CA3AF"
              value={outfitName}
              onChangeText={setOutfitName}
              maxLength={40}
            />
          </View>

          {/* Slots */}
          <View style={styles.slotsSection}>
            <Text style={styles.sectionLabel}>Select Items</Text>
            <Text style={styles.sectionHint}>Choose at least one item from your wardrobe</Text>

            <View style={styles.slotsGrid}>
              {CATEGORIES.map((cat, index) => (
                <SlotCard
                  key={cat}
                  category={cat}
                  selectedItem={selectedItems[cat]}
                  index={index}
                  onPress={() => openPicker(cat)}
                  onRemove={() => handleRemoveItem(cat)}
                />
              ))}
            </View>
          </View>

          {/* Outfit Preview if ≥2 items selected */}
          {selectedCount >= 2 && (
            <View style={styles.previewSection}>
              <Text style={styles.sectionLabel}>Outfit Preview</Text>
              <View style={styles.previewCard}>
                <View style={styles.previewItemsRow}>
                  {CATEGORIES.filter((c) => selectedItems[c]).map((cat) => (
                    <View key={cat} style={styles.previewItem}>
                      <Image
                        source={selectedItems[cat].image}
                        style={styles.previewItemImage}
                        resizeMode="cover"
                      />
                      <Text style={styles.previewItemLabel}>{CATEGORY_LABELS[cat]}</Text>
                    </View>
                  ))}
                </View>
                {outfitName.trim() ? (
                  <Text style={styles.previewOutfitName}>"{outfitName.trim()}"</Text>
                ) : null}
              </View>
            </View>
          )}

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, (!canSave || isSaving) && styles.saveButtonDisabled]}
            onPress={saveOutfit}
            disabled={!canSave || isSaving}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={22} color={canSave ? '#FFFFFF' : '#9CA3AF'} />
                <Text style={[styles.saveButtonText, !canSave && styles.saveButtonTextDisabled]}>
                  Save Outfit
                </Text>
              </>
            )}
          </TouchableOpacity>

          {!canSave && (
            <Text style={styles.saveHint}>
              {!outfitName.trim()
                ? 'Add a name to your outfit to save it'
                : 'Select at least one item to continue'}
            </Text>
          )}
        </ScrollView>
      )}

      {/* Item Picker Modal */}
      {pickerCategory && (
        <ItemPickerModal
          visible={pickerVisible}
          category={pickerCategory}
          items={wardrobeItems}
          onSelect={handleSelectItem}
          onClose={() => setPickerVisible(false)}
        />
      )}
    </Animated.View>
  );
};

// ─── Picker Modal Styles ──────────────────────────────────────────────────────
const ms = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: '80%',
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -5 },
    elevation: 20,
  },
  handle: { width: 40, height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  sheetTitle: { fontSize: 22, fontWeight: '700', color: '#111827', letterSpacing: -0.5, marginBottom: 4 },
  sheetSubtitle: { fontSize: 14, color: '#6B7280', marginBottom: 16 },
  grid: { paddingBottom: 20 },
  gridItem: { width: (width - 40 - 24) / 3, marginRight: 8, marginBottom: 16 },
  gridImage: { width: '100%', aspectRatio: 3 / 4, borderRadius: 12, backgroundColor: '#F3F4F6', marginBottom: 6 },
  gridLabel: { fontSize: 12, color: '#374151', fontWeight: '500', textAlign: 'center' },
  emptyPicker: { alignItems: 'center', paddingVertical: 40 },
  emptyPickerText: { fontSize: 15, color: '#9CA3AF', marginTop: 12, fontWeight: '500' },
});

// ─── Main Screen Styles ───────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827', textAlign: 'center', letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 13, color: '#6B7280', textAlign: 'center', marginTop: 2 },

  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderText: { marginTop: 12, fontSize: 15, color: '#6B7280', fontWeight: '500' },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 80 },

  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  sectionHint: { fontSize: 14, color: '#9CA3AF', marginBottom: 16, marginTop: -6 },

  // Name input
  nameSection: { marginBottom: 28 },
  nameInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 16,
    color: '#111827',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },

  // Slots
  slotsSection: { marginBottom: 28 },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  slotCard: {
    width: '48%',
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  slotTouchable: { flex: 1 },
  slotImage: { width: '100%', aspectRatio: 3 / 4, backgroundColor: '#F3F4F6' },
  slotOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
  },
  slotBadge: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  slotBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  slotRemove: { backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 12 },
  slotItemInfo: { padding: 10 },
  slotItemName: { fontSize: 13, fontWeight: '600', color: '#111827' },
  slotItemCategory: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },

  slotEmpty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
  slotEmptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  slotEmptyLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 4 },
  slotEmptyHint: { fontSize: 12, color: '#9CA3AF' },

  // Preview
  previewSection: { marginBottom: 28 },
  previewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    alignItems: 'center',
  },
  previewItemsRow: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 },
  previewItem: { alignItems: 'center', width: 70 },
  previewItemImage: { width: 70, height: 88, borderRadius: 12, backgroundColor: '#F3F4F6', marginBottom: 6 },
  previewItemLabel: { fontSize: 11, color: '#6B7280', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.3 },
  previewOutfitName: { fontSize: 16, fontWeight: '700', color: '#111827', textAlign: 'center', letterSpacing: -0.2 },

  // Save button
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#111827',
    borderRadius: 20,
    paddingVertical: 16,
    shadowColor: '#111827',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    marginBottom: 12,
  },
  saveButtonDisabled: { backgroundColor: '#E5E7EB', shadowOpacity: 0 },
  saveButtonText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.2 },
  saveButtonTextDisabled: { color: '#9CA3AF' },
  saveHint: { textAlign: 'center', fontSize: 13, color: '#9CA3AF', marginTop: 4 },
});

export default CreateOutfitScreen;
