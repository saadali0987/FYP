# Communities Screen Implementation

## Overview
A modern, performant React Native communities screen with Reddit-inspired discovery and Instagram-style visual design.

## Features Implemented

### ✅ Screen Structure
- **Header**: "Communities" title + Create button
- **Sticky Search Bar**: Real-time community search
- **Your Communities**: Horizontal scroll section for joined communities
- **Discover Feed**: Vertical FlatList for all other communities

### ✅ Community Card Component
- **Left**: 60x60 rounded community image
- **Middle**: Bold name, 2-line description, member count
- **Right**: Join/Joined button with loading states

### ✅ Interactions
- **Tap Card**: Opens full-screen preview modal
- **Preview Modal**: Header image, full details, recent posts preview, join/enter button
- **Swipe Down**: Closes modal (iOS pageSheet style)

### ✅ Performance Optimizations
- **FlatList** with `getItemLayout` for smooth scrolling
- **React Query** for intelligent caching and background updates
- **Pagination**: Loads 10 communities at a time
- **Skeleton Loaders**: Beautiful loading states
- **Optimistic Updates**: Instant UI feedback for join/leave actions

### ✅ Empty States
- **No Communities**: "No communities yet. Create one?"
- **Not Member**: "Join communities to see them here"
- **Search No Results**: "No communities found. Try different keywords"

### ✅ Technical Features
- **React Query Integration**: Caching, background refetching, optimistic updates
- **Pull-to-Refresh**: Manual refresh capability
- **Error Handling**: Graceful error states with retry options
- **Loading States**: Skeleton loaders and activity indicators

## Backend API Integration

Replace the mock functions in `CommunitiesScreen.js` with your actual API calls:

### 1. Fetch Communities
```javascript
// Replace fetchCommunities function
const fetchCommunities = async (page = 1, search = '') => {
  const response = await fetch(`${YOUR_API_URL}/communities?page=${page}&search=${search}&user_id=${user?.id}`);
  const data = await response.json();
  return {
    communities: data.communities,
    hasMore: data.hasMore,
    total: data.total,
  };
};
```

### 2. Join Community
```javascript
// Replace joinCommunityMutation
const joinCommunityMutation = useMutation({
  mutationFn: async (communityId) => {
    const response = await fetch(`${YOUR_API_URL}/communities/${communityId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user?.id }),
    });
    return response.json();
  },
  // ... rest of mutation config
});
```

### 3. Leave Community
```javascript
// Replace leaveCommunityMutation
const leaveCommunityMutation = useMutation({
  mutationFn: async (communityId) => {
    const response = await fetch(`${YOUR_API_URL}/communities/${communityId}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user?.id }),
    });
    return response.json();
  },
  // ... rest of mutation config
});
```

### 4. Fetch Community Details (for modal)
```javascript
// Add to CommunitiesScreen.js
const fetchCommunityDetails = async (communityId) => {
  const response = await fetch(`${YOUR_API_URL}/communities/${communityId}`);
  return response.json();
};

// Use in modal
const { data: communityDetails } = useQuery({
  queryKey: ['community', selectedCommunity?.id],
  queryFn: () => fetchCommunityDetails(selectedCommunity?.id),
  enabled: !!selectedCommunity,
});
```

## Expected API Response Formats

### Communities List
```json
{
  "communities": [
    {
      "id": "1",
      "name": "Street Style Fashion",
      "description": "Share your urban fashion finds...",
      "memberCount": 15420,
      "image": "https://example.com/image.jpg",
      "headerImage": "https://example.com/header.jpg",
      "isMember": true,
      "recentPosts": [
        {
          "id": "1",
          "title": "My new outfit",
          "image": "https://example.com/post.jpg"
        }
      ]
    }
  ],
  "hasMore": true,
  "total": 150
}
```

### Join/Leave Response
```json
{
  "success": true,
  "memberCount": 15421,
  "isMember": true
}
```

## Navigation Integration

The screen is already integrated into the app navigation. Update your navigation logic to include:

```javascript
case 'communities':
  return <CommunitiesScreen onNavigate={setActiveScreen} />;
```

## Styling Customization

The design uses a modern color palette:
- **Primary**: `#FF6B9D` (Rose pink)
- **Background**: `#F8F6FF` (Light purple)
- **Cards**: `#FFFFFF` (White)
- **Text**: `#1a1a1a` (Dark gray)

Modify the `styles` object in `CommunitiesScreen.js` to match your brand colors.

## Performance Notes

- **Image Caching**: Consider adding `react-native-fast-image` for better image performance
- **Pagination**: Implement infinite scroll by detecting when user reaches end of list
- **Search Debouncing**: Add debouncing to search input for better performance
- **Memory Management**: The component properly cleans up queries and mutations

## Future Enhancements

- **Push Notifications**: For community activity
- **Offline Support**: Cache communities for offline viewing
- **Advanced Search**: Filter by category, popularity, etc.
- **Community Creation**: Full create flow with image upload
- **Real-time Updates**: WebSocket integration for live member counts