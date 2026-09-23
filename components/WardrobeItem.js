import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, Dimensions, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
// Screen padding is 24 on each side, so width - 48. Space between items is 16.
const itemWidth = (width - 48 - 16) / 2;

const WardrobeItem = ({ item }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const validTags = (item.tags || []).filter(tag => !tag.includes("["));
  const primaryTag = validTags.length > 0 ? validTags[0] : '';
  const secondaryTags = validTags.length > 1 ? validTags.slice(1) : [];

  console.log("valid tags: ", validTags)
  return (
    <>
      <TouchableOpacity activeOpacity={0.9} onPress={() => setModalVisible(true)}>
        <View style={[styles.container, { width: itemWidth }]}>
          <View style={styles.imageContainer}>
            <Image source={item.image} style={styles.image} resizeMode="cover" />
          </View>

          <View style={styles.textContainer}>
            <Text style={styles.itemName} numberOfLines={1}>
              {item.name}
            </Text>
            {/* <Text style={styles.itemCategory} numberOfLines={1}>
              {item.category}
            </Text> */}

            <View style={styles.tagsContainer}>
              {primaryTag ? (
                <View style={styles.primaryTag}>
                  <Text style={styles.primaryTagText}>{primaryTag}</Text>
                </View>
              ) : null}
              {secondaryTags.map((tag, index) => (
                <View key={index} style={styles.secondaryTag}>
                  <Text style={styles.secondaryTagText}>{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={24} color="#111" />
            </TouchableOpacity>

            <View style={styles.modalImageContainer}>
              <Image source={item.image} style={styles.modalImage} resizeMode="contain" />
            </View>

            <View style={styles.modalDetails}>
              <Text style={styles.modalItemName}>{item.name}</Text>
              <Text style={styles.modalItemCategory}>{item.category}</Text>

              <ScrollView style={styles.modalTagsScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.modalTagsContainer}>
                  {primaryTag ? (
                    <View style={styles.modalPrimaryTag}>
                      <Text style={styles.modalPrimaryTagText}>{primaryTag}</Text>
                    </View>
                  ) : null}
                  {secondaryTags.map((tag, index) => (
                    <View key={`modal-${index}`} style={styles.modalSecondaryTag}>
                      <Text style={styles.modalSecondaryTagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  imageContainer: {
    width: '100%',
    height: itemWidth * 1.3,
    borderRadius: 16,
    backgroundColor: '#F5F5F7',
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    paddingHorizontal: 4,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  itemCategory: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
    fontWeight: '500',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  primaryTag: {
    backgroundColor: '#111',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    marginRight: 6,
    marginBottom: 4,
  },
  primaryTagText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  secondaryTag: {
    backgroundColor: '#F0F0F0',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    marginRight: 4,
    marginBottom: 4,
  },
  secondaryTagText: {
    color: '#666',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: '85%',
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  closeButton: {
    alignSelf: 'flex-end',
    marginBottom: 16,
    padding: 8,
    backgroundColor: '#F5F5F7',
    borderRadius: 20,
  },
  modalImageContainer: {
    width: '100%',
    height: '50%',
    borderRadius: 24,
    backgroundColor: '#F9F9FA',
    marginBottom: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalDetails: {
    flex: 1,
  },
  modalItemName: {
    fontSize: 30,
    fontWeight: '800',
    color: '#111',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  modalItemCategory: {
    fontSize: 16,
    color: '#888',
    fontWeight: '500',
    marginBottom: 24,
  },
  modalTagsScroll: {
    flex: 1,
  },
  modalTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  modalPrimaryTag: {
    backgroundColor: '#111',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
    marginBottom: 10,
  },
  modalPrimaryTagText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalSecondaryTag: {
    backgroundColor: '#F0F0F0',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
    marginBottom: 10,
  },
  modalSecondaryTagText: {
    color: '#444',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});

export default WardrobeItem;
