import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const BottomNavBar = ({ activeTab, onNavigate }) => {
  const navItems = [
    { id: 'home', icon: 'home-outline', activeIcon: 'home', label: 'Home' },
    { id: 'wardrobe', icon: 'shirt-outline', activeIcon: 'shirt', label: 'Wardrobe' },
    { id: 'saved-outfits', icon: 'heart-outline', activeIcon: 'heart', label: 'Saved' },
    { id: 'communities', icon: 'people-outline', activeIcon: 'people', label: 'Communities' },
    { id: 'profile', icon: 'person-outline', activeIcon: 'person', label: 'Profile' },
  ];

  const handleNavPress = (tabId) => {
    if (onNavigate) {
      onNavigate(tabId);
    } else {
      console.log(`Navigate to ${tabId}`);
    }
  };

  return (
    <View style={styles.container}>
      {navItems.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={styles.navItem}
            onPress={() => handleNavPress(item.id)}
          >
            <Ionicons
              name={isActive ? item.activeIcon : item.icon}
              size={24}
              color={isActive ? '#DC143C' : '#999999'}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingVertical: 12,
    paddingBottom: 20,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
});

export default BottomNavBar;

