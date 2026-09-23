import React, { useState, useEffect, useCallback } from 'react';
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
  RefreshControl,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useUser } from '@clerk/clerk-expo';
import BottomNavBar from './BottomNavBar';

const { width, height } = Dimensions.get('window');

// Mock data for now - will be replaced with API calls
const MOCK_COMMUNITIES = [
  {
    id: '1',
    name: 'Daily Fits',
    description: 'Drop your outfits, get inspo, no judgment zone',
    memberCount: 15420,
    image: 'https://picsum.photos/200/200?random=1',
    headerImage: 'https://picsum.photos/400/200?random=1',
    isMember: true,
    recentPosts: [
      { id: '1', title: 'My new street style outfit', image: 'https://picsum.photos/100/100?random=2' },
      { id: '2', title: 'Vintage finds this weekend', image: 'https://picsum.photos/100/100?random=3' },
      { id: '3', title: 'Color blocking trends', image: 'https://picsum.photos/100/100?random=4' },
    ],
  },
  {
    id: '2',
    name: 'Thrift It',
    description: 'Thrifting hauls, vintage finds & eco vibes',
    memberCount: 8920,
    image: 'https://picsum.photos/200/200?random=5',
    headerImage: 'https://picsum.photos/400/200?random=5',
    isMember: false,
    recentPosts: [
      { id: '4', title: 'Sustainable brands to try', image: 'https://picsum.photos/100/100?random=6' },
      { id: '5', title: 'Thrifting tips', image: 'https://picsum.photos/100/100?random=7' },
      { id: '6', title: 'Eco materials guide', image: 'https://picsum.photos/100/100?random=8' },
    ],
  },
  {
    id: '3',
    name: 'Fast Nuces',
    description: 'Uni fits, fast fashion hauls & trend discussions',
    memberCount: 25600,
    image: 'https://picsum.photos/200/200?random=9',
    headerImage: 'https://picsum.photos/400/200?random=9',
    isMember: true,
    recentPosts: [
      { id: '7', title: 'New Balenciaga collection', image: 'https://picsum.photos/100/100?random=10' },
      { id: '8', title: 'Gucci spring 2024', image: 'https://picsum.photos/100/100?random=11' },
      { id: '9', title: 'Louis Vuitton collab', image: 'https://picsum.photos/100/100?random=12' },
    ],
  },
  {
    id: '4',
    name: 'Vintage',
    description: 'Vintage pickups, second-hand finds & Y2K nostalgia',
    memberCount: 12340,
    image: 'https://picsum.photos/200/200?random=13',
    headerImage: 'https://picsum.photos/400/200?random=13',
    isMember: false,
    recentPosts: [
      { id: '10', title: '70s fashion revival', image: 'https://picsum.photos/100/100?random=14' },
      { id: '11', title: 'Thrift store gems', image: 'https://picsum.photos/100/100?random=15' },
      { id: '12', title: 'Vintage care tips', image: 'https://picsum.photos/100/100?random=16' },
    ],
  },
  {
    id: '5',
    name: 'Modeling & Photography',
    description: 'Show off your fit pics, styling tips & mirror selfies',
    memberCount: 18750,
    image: 'https://picsum.photos/200/200?random=17',
    headerImage: 'https://picsum.photos/400/200?random=17',
    isMember: true,
    recentPosts: [
      { id: '13', title: 'Lighting techniques', image: 'https://picsum.photos/100/100?random=18' },
      { id: '14', title: 'Model poses guide', image: 'https://picsum.photos/100/100?random=19' },
      { id: '15', title: 'Editing workflow', image: 'https://picsum.photos/100/100?random=20' },
    ],
  },
];

const CommunitiesScreen = ({ onNavigate }) => {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommunity, setSelectedCommunity] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCommunityName, setNewCommunityName] = useState('');
  const [newCommunityDescription, setNewCommunityDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Mock API functions - replace with real API calls later
  const fetchCommunities = async (page = 1, search = '') => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    let filteredCommunities = MOCK_COMMUNITIES;

    if (search) {
      filteredCommunities = MOCK_COMMUNITIES.filter(community =>
        community.name.toLowerCase().includes(search.toLowerCase()) ||
        community.description.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Simulate pagination
    const startIndex = (page - 1) * 10;
    const endIndex = startIndex + 10;
    const paginatedCommunities = filteredCommunities.slice(startIndex, endIndex);

    return {
      communities: paginatedCommunities,
      hasMore: endIndex < filteredCommunities.length,
      total: filteredCommunities.length,
    };
  };

  const createCommunity = async (name, description) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const newCommunity = {
      id: Date.now().toString(),
      name,
      description,
      memberCount: 1,
      image: `https://picsum.photos/200/200?random=${Math.floor(Math.random() * 1000)}`,
      headerImage: `https://picsum.photos/400/200?random=${Math.floor(Math.random() * 1000)}`,
      isMember: true,
      recentPosts: [],
    };

    return newCommunity;
  };

  // React Query hooks
  const {
    data: communitiesData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['communities', searchQuery],
    queryFn: () => fetchCommunities(1, searchQuery),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const joinCommunityMutation = useMutation({
    mutationFn: async (communityId) => {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 500));
      return { communityId, success: true };
    },
    onMutate: async (communityId) => {
      // Optimistic update
      await queryClient.cancelQueries({ queryKey: ['communities', searchQuery] });

      const previousData = queryClient.getQueryData(['communities', searchQuery]);

      queryClient.setQueryData(['communities', searchQuery], (old) => ({
        ...old,
        communities: old.communities.map(community =>
          community.id === communityId
            ? { ...community, isMember: true, memberCount: community.memberCount + 1 }
            : community
        ),
      }));

      return { previousData };
    },
    onError: (err, communityId, context) => {
      // Revert optimistic update on error
      if (context?.previousData) {
        queryClient.setQueryData(['communities', searchQuery], context.previousData);
      }
      Alert.alert('Error', 'Failed to join community. Please try again.');
    },
  });

  const leaveCommunityMutation = useMutation({
    mutationFn: async (communityId) => {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 500));
      return { communityId, success: true };
    },
    onMutate: async (communityId) => {
      // Optimistic update
      await queryClient.cancelQueries({ queryKey: ['communities', searchQuery] });

      const previousData = queryClient.getQueryData(['communities', searchQuery]);

      queryClient.setQueryData(['communities', searchQuery], (old) => ({
        ...old,
        communities: old.communities.map(community =>
          community.id === communityId
            ? { ...community, isMember: false, memberCount: community.memberCount - 1 }
            : community
        ),
      }));

      return { previousData };
    },
    onError: (err, communityId, context) => {
      // Revert optimistic update on error
      if (context?.previousData) {
        queryClient.setQueryData(['communities', searchQuery], context.previousData);
      }
      Alert.alert('Error', 'Failed to leave community. Please try again.');
    },
  });

  const createCommunityMutation = useMutation({
    mutationFn: async ({ name, description }) => {
      return await createCommunity(name, description);
    },
    onSuccess: (newCommunity) => {
      // Add to cache
      queryClient.setQueryData(['communities', searchQuery], (old) => ({
        ...old,
        communities: [newCommunity, ...old.communities],
      }));
      setShowCreateModal(false);
      setNewCommunityName('');
      setNewCommunityDescription('');
      // Navigate to the new community
      onNavigate({ screen: 'community', data: newCommunity });
    },
    onError: () => {
      Alert.alert('Error', 'Failed to create community. Please try again.');
    },
  });

  const communities = communitiesData?.communities || [];
  const yourCommunities = communities.filter(c => c.isMember);
  const discoverCommunities = communities.filter(c => !c.isMember);

  const handleJoinCommunity = (communityId) => {
    joinCommunityMutation.mutate(communityId);
  };

  const handleLeaveCommunity = (communityId) => {
    leaveCommunityMutation.mutate(communityId);
  };

  const handleCreateCommunity = () => {
    if (!newCommunityName.trim() || !newCommunityDescription.trim()) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }
    createCommunityMutation.mutate({
      name: newCommunityName.trim(),
      description: newCommunityDescription.trim(),
    });
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  const handleSearch = (text) => {
    setSearchQuery(text);
  };

  const renderCommunityCard = ({ item }) => (
    <TouchableOpacity
      style={styles.communityCard}
      onPress={() => setSelectedCommunity(item)}
      activeOpacity={0.7}
    >
      <Image source={{ uri: item.image }} style={styles.communityImage} />
      <View style={styles.communityInfo}>
        <Text style={styles.communityName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.communityDescription} numberOfLines={2}>
          {item.description}
        </Text>
        <Text style={styles.memberCount}>
          {item.memberCount.toLocaleString()} members
        </Text>
      </View>
      <TouchableOpacity
        style={[
          styles.joinButton,
          item.isMember && styles.joinedButton,
        ]}
        onPress={() => item.isMember ? handleLeaveCommunity(item.id) : handleJoinCommunity(item.id)}
        disabled={joinCommunityMutation.isPending || leaveCommunityMutation.isPending}
      >
        {joinCommunityMutation.isPending || leaveCommunityMutation.isPending ? (
          <ActivityIndicator size="small" color={item.isMember ? "#666" : "#fff"} />
        ) : (
          <Text style={[
            styles.joinButtonText,
            item.isMember && styles.joinedButtonText,
          ]}>
            {item.isMember ? 'Joined' : 'Join'}
          </Text>
        )}
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderYourCommunities = () => {
    if (yourCommunities.length === 0) return null;

    return (
      <View style={styles.yourCommunitiesSection}>
        <Text style={styles.sectionTitle}>Your Communities</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.yourCommunitiesScroll}
        >
          {yourCommunities.map((community) => (
            <TouchableOpacity
              key={community.id}
              style={styles.yourCommunityCard}
              onPress={() => onNavigate({ screen: 'community', data: community })}
              activeOpacity={0.7}
            >
              <Image source={{ uri: community.image }} style={styles.yourCommunityImage} />
              <Text style={styles.yourCommunityName} numberOfLines={1}>
                {community.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderEmptyState = () => {
    if (isLoading) return null;

    if (searchQuery && communities.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={64} color="#ccc" />
          <Text style={styles.emptyStateTitle}>No communities found</Text>
          <Text style={styles.emptyStateSubtitle}>
            Try different keywords or check your spelling
          </Text>
        </View>
      );
    }

    if (communities.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={64} color="#ccc" />
          <Text style={styles.emptyStateTitle}>No communities yet</Text>
          <Text style={styles.emptyStateSubtitle}>
            Be the first to create a community!
          </Text>
          <TouchableOpacity style={styles.createButton}>
            <Text style={styles.createButtonText}>Create Community</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return null;
  };

  const renderSkeletonLoader = () => (
    <View style={styles.skeletonContainer}>
      {Array.from({ length: 5 }).map((_, index) => (
        <View key={index} style={styles.skeletonCard}>
          <View style={styles.skeletonImage} />
          <View style={styles.skeletonContent}>
            <View style={styles.skeletonTitle} />
            <View style={styles.skeletonDescription} />
            <View style={styles.skeletonMembers} />
          </View>
          <View style={styles.skeletonButton} />
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Communities</Text>
        <TouchableOpacity style={styles.createButtonSmall} onPress={() => setShowCreateModal(true)}>
          <Ionicons name="add" size={24} color="#FF6B9D" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search communities..."
            value={searchQuery}
            onChangeText={handleSearch}
            placeholderTextColor="#999"
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close" size={20} color="#999" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Content */}
      {isLoading ? (
        renderSkeletonLoader()
      ) : (
        <FlatList
          data={discoverCommunities}
          keyExtractor={(item) => item.id}
          renderItem={renderCommunityCard}
          ListHeaderComponent={renderYourCommunities}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={['#FF6B9D']}
              tintColor="#FF6B9D"
            />
          }
          getItemLayout={(data, index) => ({
            length: 100, // Approximate height of each item
            offset: 100 * index,
            index,
          })}
          initialNumToRender={10}
          maxToRenderPerBatch={5}
          windowSize={10}
        />
      )}

      {/* Community Preview Modal */}
      <Modal
        visible={!!selectedCommunity}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedCommunity(null)}
      >
        {selectedCommunity && (
          <View style={styles.modalContainer}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setSelectedCommunity(null)}
              >
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              {/* Header Image */}
              <Image
                source={{ uri: selectedCommunity.headerImage }}
                style={styles.modalHeaderImage}
                resizeMode="cover"
              />

              {/* Community Info */}
              <View style={styles.modalInfo}>
                <Image
                  source={{ uri: selectedCommunity.image }}
                  style={styles.modalAvatar}
                />
                <View style={styles.modalTextInfo}>
                  <Text style={styles.modalName}>{selectedCommunity.name}</Text>
                  <Text style={styles.modalDescription}>{selectedCommunity.description}</Text>
                  <Text style={styles.modalMemberCount}>
                    {selectedCommunity.memberCount.toLocaleString()} members
                  </Text>
                </View>
              </View>

              {/* Recent Posts Preview */}
              <View style={styles.recentPostsSection}>
                <Text style={styles.recentPostsTitle}>Recent Posts</Text>
                <View style={styles.postsGrid}>
                  {selectedCommunity.recentPosts.map((post) => (
                    <View key={post.id} style={styles.postPreview}>
                      <Image source={{ uri: post.image }} style={styles.postImage} />
                      <Text style={styles.postTitle} numberOfLines={2}>
                        {post.title}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>

            {/* Action Button */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.modalActionButton,
                  selectedCommunity.isMember && styles.modalJoinedButton,
                ]}
                onPress={() => {
                  if (selectedCommunity.isMember) {
                    // Enter community
                    setSelectedCommunity(null);
                    onNavigate({ screen: 'community', data: selectedCommunity });
                  } else {
                    handleJoinCommunity(selectedCommunity.id);
                    // After joining, navigate to community
                    setTimeout(() => {
                      setSelectedCommunity(null);
                      onNavigate({ screen: 'community', data: { ...selectedCommunity, isMember: true, memberCount: selectedCommunity.memberCount + 1 } });
                    }, 600); // Wait for mutation to complete
                  }
                }}
              >
                <Text style={[
                  styles.modalActionButtonText,
                  selectedCommunity.isMember && styles.modalJoinedButtonText,
                ]}>
                  {selectedCommunity.isMember ? 'Enter Community' : 'Join Community'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>

      {/* Create Community Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create Community</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowCreateModal(false)}
            >
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.inputLabel}>Community Name</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter community name"
              value={newCommunityName}
              onChangeText={setNewCommunityName}
              maxLength={50}
              placeholderTextColor="#999"
            />

            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Describe your community"
              value={newCommunityDescription}
              onChangeText={setNewCommunityDescription}
              multiline
              numberOfLines={4}
              maxLength={200}
              textAlignVertical="top"
              placeholderTextColor="#999"
            />

            <Text style={styles.helperText}>
              Communities are spaces for fashion enthusiasts to share ideas, get inspiration, and connect with like-minded people.
            </Text>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.createCommunityButton, (!newCommunityName.trim() || !newCommunityDescription.trim() || createCommunityMutation.isPending) && styles.disabledButton]}
              onPress={handleCreateCommunity}
              disabled={!newCommunityName.trim() || !newCommunityDescription.trim() || createCommunityMutation.isPending}
            >
              {createCommunityMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.createCommunityButtonText}>Create Community</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
  content: {
    flex: 1,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1a1a1a',
    letterSpacing: -0.5,
  },
  createButtonSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0F5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Search
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },

  // Your Communities Section
  yourCommunitiesSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginHorizontal: 20,
    marginBottom: 12,
  },
  yourCommunitiesScroll: {
    paddingHorizontal: 20,
  },
  yourCommunityCard: {
    width: 80,
    marginRight: 16,
    alignItems: 'center',
  },
  yourCommunityImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 8,
    backgroundColor: '#F0F0F0',
  },
  yourCommunityName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },

  // Community Cards
  communityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  communityImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
    backgroundColor: '#F0F0F0',
  },
  communityInfo: {
    flex: 1,
    marginRight: 16,
  },
  communityName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  communityDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
  memberCount: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  joinButton: {
    backgroundColor: '#FF6B9D',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 70,
    alignItems: 'center',
  },
  joinedButton: {
    backgroundColor: '#E0E0E0',
  },
  joinButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  joinedButtonText: {
    color: '#666',
  },

  // List Container
  listContainer: {
    paddingTop: 20,
    paddingBottom: 100,
  },

  // Empty States
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 24,
  },
  createButton: {
    backgroundColor: '#FF6B9D',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // Skeleton Loaders
  skeletonContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  skeletonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
  },
  skeletonImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F0F0F0',
    marginRight: 16,
  },
  skeletonContent: {
    flex: 1,
    marginRight: 16,
  },
  skeletonTitle: {
    height: 16,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    marginBottom: 8,
  },
  skeletonDescription: {
    height: 12,
    backgroundColor: '#F0F0F0',
    borderRadius: 6,
    marginBottom: 6,
    width: '80%',
  },
  skeletonMembers: {
    height: 12,
    backgroundColor: '#F0F0F0',
    borderRadius: 6,
    width: '40%',
  },
  skeletonButton: {
    width: 70,
    height: 32,
    backgroundColor: '#F0F0F0',
    borderRadius: 16,
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 10,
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
  },
  modalHeaderImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#F0F0F0',
  },
  modalInfo: {
    flexDirection: 'row',
    padding: 20,
    alignItems: 'flex-start',
  },
  modalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
    backgroundColor: '#F0F0F0',
  },
  modalTextInfo: {
    flex: 1,
  },
  modalName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
    lineHeight: 24,
  },
  modalMemberCount: {
    fontSize: 14,
    color: '#999',
    fontWeight: '500',
  },
  recentPostsSection: {
    padding: 20,
  },
  recentPostsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  postsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  postPreview: {
    flex: 1,
    marginHorizontal: 4,
  },
  postImage: {
    width: '100%',
    height: 100,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F0F0F0',
  },
  postTitle: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  modalActionButton: {
    backgroundColor: '#FF6B9D',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalJoinedButton: {
    backgroundColor: '#E0E0E0',
  },
  modalActionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalJoinedButtonText: {
    color: '#666',
  },

  // Create Community Modal
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 8,
    marginTop: 16,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#FAFAFA',
  },
  helperText: {
    fontSize: 14,
    color: '#666',
    marginTop: 16,
    lineHeight: 20,
  },
  createCommunityButton: {
    backgroundColor: '#FF6B9D',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  createCommunityButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CommunitiesScreen;