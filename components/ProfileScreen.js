import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser, useAuth } from '@clerk/clerk-expo';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavBar from './BottomNavBar';

const ProfileScreen = ({ onNavigate }) => {
  const { user, isLoaded } = useUser();
  const { signOut } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isLoaded && user) {
      setName(user.fullName || user.firstName || '');
      setProfileImage(user.imageUrl);
      loadDescription();
    }
  }, [isLoaded, user]);

  const loadDescription = async () => {
    try {
      if (user?.id) {
        const savedDescription = await AsyncStorage.getItem(`user_desc_${user.id}`);
        if (savedDescription) {
          setDescription(savedDescription);
        }
      }
    } catch (e) {
      console.error('Failed to load description', e);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const nameParts = name.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      await user.update({
        firstName,
        lastName,
      });

      if (user?.id) {
        await AsyncStorage.setItem(`user_desc_${user.id}`, description);
      }
      
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setName(user.fullName || user.firstName || '');
      setProfileImage(user.imageUrl);
      loadDescription();
    }
    setIsEditing(false);
  };

  const pickImage = async () => {
    if (!isEditing) return;
    
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Sorry, we need camera roll permissions to make this work!');
        return;
      }

      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled) {
        setIsSaving(true);
        const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
        await user.setProfileImage({
          file: base64Image
        });
        setProfileImage(user.imageUrl);
      }
    } catch (err) {
      console.error('Failed to upload image', err);
      Alert.alert('Error', 'Failed to update profile image.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
          try {
            await signOut();
          } catch (err) {
            console.error('Error signing out:', err);
          }
        }
      }
    ]);
  };

  if (!isLoaded || !user) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#DC143C" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {isEditing ? (
          <TouchableOpacity onPress={handleCancel} disabled={isSaving}>
            <Text style={styles.headerBtnText}>Cancel</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.headerTitle}>Profile</Text>
        )}

        {isEditing && (
          <Text style={[styles.headerTitle, { fontSize: 18 }]}>Edit Profile</Text>
        )}

        {!isEditing ? (
          <TouchableOpacity onPress={() => setIsEditing(true)}>
            <Text style={styles.headerBtnText}>Edit</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handleSave} disabled={isSaving}>
            {isSaving ? (
              <ActivityIndicator size="small" color="#DC143C" />
            ) : (
              <Text style={[styles.headerBtnText, styles.headerSaveText]}>Save</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <TouchableOpacity onPress={pickImage} disabled={!isEditing}>
              <View style={styles.avatarContainer}>
                {profileImage ? (
                  <Image source={{ uri: profileImage }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarLetter}>
                      {name ? name.charAt(0).toUpperCase() : 'U'}
                    </Text>
                  </View>
                )}
                {isEditing && (
                  <View style={styles.editBadge}>
                    <Ionicons name="camera" size={16} color="#FFF" />
                  </View>
                )}
              </View>
            </TouchableOpacity>
            {!isEditing && (
              <Text style={styles.userName}>{user.fullName || user.firstName || 'User'}</Text>
            )}
            {!isEditing && (
              <Text style={styles.userEmail}>
                {user.primaryEmailAddress?.emailAddress}
              </Text>
            )}
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            <Text style={styles.label}>Name</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Your Name"
                placeholderTextColor="#999"
              />
            ) : (
              <Text style={styles.readOnlyText}>{name || 'Not provided'}</Text>
            )}

            <Text style={[styles.label, { marginTop: 20 }]}>About Me</Text>
            {isEditing ? (
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Write something about your style..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            ) : (
              <Text style={[styles.readOnlyText, !description && { color: '#999' }]}>
                {description || 'No description provided.'}
              </Text>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionSection}>
            <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
              <Ionicons name="log-out-outline" size={20} color="#DC143C" />
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomNavBar activeTab="profile" onNavigate={onNavigate} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFC',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 15,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#222',
  },
  headerBtnText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
    marginBottom: 2,
  },
  headerSaveText: {
    color: '#DC143C',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 30,
  },
  avatarContainer: {
    position: 'relative',
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#EAEAEA',
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#DC143C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFF',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#DC143C',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FAFAFC',
  },
  userName: {
    marginTop: 16,
    fontSize: 22,
    fontWeight: 'bold',
    color: '#222',
  },
  userEmail: {
    marginTop: 4,
    fontSize: 14,
    color: '#666',
  },
  formSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#F7F7F9',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#222',
    borderWidth: 1,
    borderColor: '#EEE',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  readOnlyText: {
    fontSize: 16,
    color: '#222',
    paddingVertical: 10,
    lineHeight: 24,
  },
  actionSection: {
    marginTop: 30,
    marginBottom: 100,
    alignItems: 'center',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: '#FFEBEE',
  },
  signOutText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#DC143C',
  },
});

export default ProfileScreen;
