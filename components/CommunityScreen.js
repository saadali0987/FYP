import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  Modal,
  ScrollView,
  Alert,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useUser } from '@clerk/clerk-expo';
import BottomNavBar from './BottomNavBar';

const { width, height } = Dimensions.get('window');

// Mock posts data - replace with API calls later
const MOCK_POSTS = [
  {
    id: '1',
    userId: 'user1',
    userName: 'Saad',
    userAvatar: 'https://picsum.photos/40/40?random=21',
    content: 'Last semester at fast',
    image: 'data:image/jpeg;base64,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',
    likes: 24,
    comments: 5,
    commentsData: [
      {
        id: '1-1',
        userId: 'user10',
        userName: 'fahad',
        userAvatar: 'https://picsum.photos/40/40?random=31',
        message: 'Will miss this place so much😭',
        timestamp: new Date(Date.now() - 90 * 60 * 1000),
      },
      {
        id: '1-2',
        userId: 'user11',
        userName: 'susman',
        userAvatar: 'https://picsum.photos/40/40?random=32',
        message: 'time passes so fast! can’t believe it’s been 4 years already',
        timestamp: new Date(Date.now() - 45 * 60 * 1000),
      },
    ],
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    isLiked: false,
  },
  {
    id: '2',
    userId: 'user2',
    userName: 'saad',
    userAvatar: 'https://picsum.photos/40/40?random=23',
    content: 'testing out the new wardrobe app - this is a test post',
    image: 'https://picsum.photos/300/300?random=24',
    likes: 18,
    comments: 3,
    commentsData: [
      {
        id: '2-1',
        userId: 'user12',
        userName: 'fahad',
        userAvatar: 'https://picsum.photos/40/40?random=33',
        message: 'lol nice test post haha',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
    ],
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
    isLiked: true,
  },
  {
    id: '3',
    userId: 'user3',
    userName: 'usman',
    userAvatar: 'https://picsum.photos/40/40?random=25',
    content: 'anyone else get too many hauls and not wear half their clothes? just me?',
    image: 'https://picsum.photos/300/300?random=26',
    likes: 31,
    comments: 8,
    commentsData: [
      {
        id: '3-1',
        userId: 'user13',
        userName: 'ria_vintage',
        userAvatar: 'https://picsum.photos/40/40?random=34',
        message: 'literally me every week lol',
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000),
      },
      {
        id: '3-2',
        userId: 'user14',
        userName: 'styles.by.emma',
        userAvatar: 'https://picsum.photos/40/40?random=35',
        message: 'same bro i need help 😭',
        timestamp: new Date(Date.now() - 90 * 60 * 1000),
      },
    ],
    timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
    isLiked: false,
  },
];

const CommunityScreen = ({ community, onNavigate }) => {
  const { user } = useUser();
  const [posts, setPosts] = useState(MOCK_POSTS);
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostImage, setNewPostImage] = useState(null);
  const [isPosting, setIsPosting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState({});

  useEffect(() => {
    const requestPermissions = async () => {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission required',
          'We need access to your photo library to let you upload images.'
        );
      }
    };

    requestPermissions();
  }, []);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets?.length > 0) {
        setNewPostImage(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Could not open the photo library. Please try again.');
    }
  };

  // Mock API functions - replace with real API calls later
  const createPost = async (content, image) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const newPost = {
      id: Date.now().toString(),
      userId: user.id,
      userName: user.firstName || 'Anonymous',
      userAvatar: user.imageUrl || 'https://picsum.photos/40/40?random=99',
      content,
      image,
      likes: 0,
      comments: 0,
      commentsData: [],
      timestamp: new Date(),
      isLiked: false,
    };

    return newPost;
  };

  const likePost = async (postId) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    return { postId, success: true };
  };

  const createComment = async (postId, message) => {
    await new Promise(resolve => setTimeout(resolve, 500));

    return {
      id: `${postId}-${Date.now()}`,
      userId: user.id,
      userName: user.firstName || 'You',
      userAvatar: user.imageUrl || 'https://picsum.photos/40/40?random=50',
      message,
      timestamp: new Date(),
    };
  };

  const handleAddComment = async (postId) => {
    const message = (commentDrafts[postId] || '').trim();
    if (!message) return;

    try {
      const comment = await createComment(postId, message);
      setPosts(posts.map(post =>
        post.id === postId
          ? {
            ...post,
            comments: (post.commentsData?.length ?? post.comments) + 1,
            commentsData: [...(post.commentsData || []), comment],
          }
          : post
      ));
      setCommentDrafts({
        ...commentDrafts,
        [postId]: '',
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to post comment. Please try again.');
    }
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) {
      Alert.alert('Error', 'Please enter some content for your post.');
      return;
    }

    setIsPosting(true);
    try {
      const imageUrl = newPostImage?.trim() ? newPostImage.trim() : null;
      const newPost = await createPost(newPostContent, imageUrl);
      setPosts([newPost, ...posts]);
      setNewPostContent('');
      setNewPostImage(null);
    } catch (error) {
      Alert.alert('Error', 'Failed to create post. Please try again.');
    } finally {
      setIsPosting(false);
    }
  };

  const handleLikePost = async (postId) => {
    try {
      await likePost(postId);
      setPosts(posts.map(post =>
        post.id === postId
          ? {
            ...post,
            isLiked: !post.isLiked,
            likes: post.isLiked ? post.likes - 1 : post.likes + 1
          }
          : post
      ));
    } catch (error) {
      Alert.alert('Error', 'Failed to like post. Please try again.');
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}d ago`;
    } else if (hours > 0) {
      return `${hours}h ago`;
    } else {
      return 'Just now';
    }
  };

  const renderPost = ({ item }) => (
    <View style={styles.postCard}>
      {/* Post Header */}
      <View style={styles.postHeader}>
        <Image source={{ uri: item.userAvatar }} style={styles.userAvatar} />
        <View style={styles.postUserInfo}>
          <Text style={styles.userName}>{item.userName}</Text>
          <Text style={styles.postTimestamp}>{formatTimestamp(item.timestamp)}</Text>
        </View>
      </View>

      {/* Post Content */}
      <Text style={styles.postContent}>{item.content}</Text>

      {/* Post Image */}
      {item.image && (
        <Image source={{ uri: item.image }} style={styles.postImage} />
      )}

      {/* Post Actions */}
      <View style={styles.postActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleLikePost(item.id)}
        >
          <Ionicons
            name={item.isLiked ? "heart" : "heart-outline"}
            size={20}
            color={item.isLiked ? "#FF6B9D" : "#666"}
          />
          <Text style={[styles.actionText, item.isLiked && styles.likedText]}>
            {item.likes}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton}>
          <Ionicons name="chatbubble-outline" size={20} color="#666" />
          <Text style={styles.actionText}>{item.commentsData?.length ?? item.comments}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton}>
          <Ionicons name="share-outline" size={20} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Comment Thread */}
      <View style={styles.commentThread}>
        {(item.commentsData || []).slice(-2).map((comment) => (
          <View key={comment.id} style={styles.commentRow}>
            <Image source={{ uri: comment.userAvatar }} style={styles.commentAvatar} />
            <View style={styles.commentContent}>
              <Text style={styles.commentAuthor}>{comment.userName}</Text>
              <Text style={styles.commentMessage}>{comment.message}</Text>
            </View>
          </View>
        ))}
        {(item.commentsData || []).length > 2 && (
          <Text style={styles.commentCount}>
            View all {item.commentsData.length} comments
          </Text>
        )}
      </View>

      <View style={styles.commentInputRow}>
        <TextInput
          style={styles.commentInput}
          placeholder="Add a comment..."
          placeholderTextColor="#999"
          value={commentDrafts[item.id] || ''}
          onChangeText={(text) => setCommentDrafts({ ...commentDrafts, [item.id]: text })}
        />
        <TouchableOpacity
          style={[styles.commentPostButton, !(commentDrafts[item.id] || '').trim() && styles.disabledButton]}
          onPress={() => handleAddComment(item.id)}
          disabled={!(commentDrafts[item.id] || '').trim()}
        >
          <Text style={styles.commentPostButtonText}>Post</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="document-text-outline" size={64} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No posts yet</Text>
      <Text style={styles.emptyStateSubtitle}>
        Be the first to share something in this community!
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => onNavigate('communities')}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Image source={{ uri: community.image }} style={styles.headerAvatar} />
          <View>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {community.name}
            </Text>
            <Text style={styles.headerSubtitle}>
              {community.memberCount.toLocaleString()} members
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.postComposer}>
        <Image source={{ uri: user?.imageUrl || 'https://picsum.photos/40/40?random=99' }} style={styles.composerAvatar} />
        <View style={styles.composerInputWrapper}>
          <TextInput
            style={styles.composerInput}
            placeholder={`Share something with ${community.name}...`}
            placeholderTextColor="#999"
            value={newPostContent}
            onChangeText={setNewPostContent}
            multiline
          />
          <View style={styles.imageInputRow}>
            <TouchableOpacity style={styles.imagePickerButton} onPress={pickImage}>
              <Ionicons name="image-outline" size={20} color="#FF6B9D" />
              <Text style={styles.imagePickerButtonText}>
                {newPostImage ? 'Change photo' : 'Add photo'}
              </Text>
            </TouchableOpacity>
            {newPostImage ? (
              <TouchableOpacity style={styles.removeImageButton} onPress={() => setNewPostImage(null)}>
                <Ionicons name="close-circle" size={28} color="#FF6B9D" />
              </TouchableOpacity>
            ) : null}
          </View>
          {newPostImage ? (
            <Image source={{ uri: newPostImage }} style={styles.imagePreview} />
          ) : null}
          <TouchableOpacity
            style={[styles.composerButton, (!newPostContent.trim() || isPosting) && styles.disabledButton]}
            onPress={handleCreatePost}
            disabled={!newPostContent.trim() || isPosting}
          >
            {isPosting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.composerButtonText}>Post</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Posts List */}
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.postsContainer}
        showsVerticalScrollIndicator={false}
      />

      {/* Bottom Navigation */}
      <BottomNavBar activeTab="communities" onNavigate={onNavigate} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F6FF',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8F8F8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    flex: 1,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#999',
  },
  // Post Composer
  postComposer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 24,

    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  composerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: '#F0F0F0',
  },
  composerInputWrapper: {
    flex: 1,
  },
  composerInput: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FAFAFA',
    marginBottom: 12,
  },
  imageInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  imagePickerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 20,
    backgroundColor: '#FAFAFA',
  },
  imagePickerButtonText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 8,
  },
  removeImageButton: {
    marginLeft: 10,
  },
  imagePreview: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: '#F0F0F0',
  },
  composerButton: {
    alignSelf: 'flex-end',
    backgroundColor: '#FF6B9D',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  composerButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  postCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
    backgroundColor: '#F0F0F0',
  },
  postUserInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  postTimestamp: {
    fontSize: 12,
    color: '#999',
  },
  postContent: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: '#F0F0F0',
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  actionText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
  },
  likedText: {
    color: '#FF6B9D',
  },
  commentThread: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingBottom: 12,
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  commentAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 10,
    backgroundColor: '#F0F0F0',
  },
  commentContent: {
    flex: 1,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  commentMessage: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  commentCount: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#FAFAFA',
    marginRight: 8,
  },
  commentPostButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#FF6B9D',
  },
  commentPostButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 40,
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8F8F8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  postInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
    minHeight: 120,
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#F0F0F0',
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    borderStyle: 'dashed',
  },
  addImageText: {
    fontSize: 16,
    color: '#FF6B9D',
    marginLeft: 8,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  createPostButton: {
    backgroundColor: '#FF6B9D',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#CCC',
  },
  createPostButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CommunityScreen;