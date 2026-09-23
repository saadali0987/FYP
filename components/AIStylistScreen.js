import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Image,
  Share,
  Platform,
  LayoutAnimation,
  UIManager,
  Animated,
  Alert,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser, useAuth } from '@clerk/clerk-expo';
import Header from './Header';
import BottomNavBar from './BottomNavBar';

const BACKEND_API_URL = process.env.EXPO_PUBLIC_BACKEND_API || 'http://localhost:3000';
const QUICK_PROMPTS = ['Party', 'Gym', 'Date Night', 'Interview', 'Vacation', 'Work', 'Casual'];

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const AIStylistScreen = ({ onNavigate }) => {
  const { user } = useUser();
  const { getToken } = useAuth();
  const [messages, setMessages] = useState(null);
  const [isLoadingChat, setIsLoadingChat] = useState(true);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [savedOutfits, setSavedOutfits] = useState(new Set());
  const [wornOutfits, setWornOutfits] = useState(new Set());
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [outfitToSave, setOutfitToSave] = useState(null);
  const [outfitName, setOutfitName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [isSuggestionMode, setIsSuggestionMode] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);
  const cardAnim = useRef(new Animated.Value(0)).current;

  const WELCOME_MESSAGE = {
    id: 'ai-welcome',
    sender: 'ai',
    text: "Hi there! 👋 I'm your AI Stylist. Ask me anything about fashion and style. When you're ready to see outfit picks from your wardrobe, tap \"Suggest Outfit\" below!",
    outfits: [],
  };


  useEffect(() => {
    const loadChatHistory = async () => {
      try {
        setMessages([WELCOME_MESSAGE]);
      } catch (err) {
        console.error('Error loading chat history:', err);
        setMessages([WELCOME_MESSAGE]);
      } finally {
        setIsLoadingChat(false);
      }
    };

    loadChatHistory();
  }, []);

  // Save chat history to AsyncStorage whenever messages change
  useEffect(() => {
    // Chat is cleared on app restart - no persistence needed
  }, [messages]);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages, isLoading]);

  useEffect(() => {
    const latest = messages?.[messages.length - 1];
    if (latest?.sender === 'ai' && !latest?.pending) {
      Animated.spring(cardAnim, {
        toValue: 1,
        useNativeDriver: true,
        friction: 10,
      }).start();
    }
  }, [messages]);

  const fetchStylistResponse = async (prompt) => {
    try {
      console.log('Fetching stylist response for prompt:', prompt);
      const response = await fetch(`${BACKEND_API_URL}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: "123e4567-e89b-12d3-a456-426614174000",
          query: prompt,
        }),
      });

      console.log('API response status:', response.status);
      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      const data = await response.json();

      if (!data || !Array.isArray(data.recommendations)) {
        throw new Error('Invalid response payload');
      }

      data.recommendations.forEach((rec, i) => {
  console.log(`rec[${i}] keys:`, Object.keys(rec));
  console.log(`rec[${i}].lower:`, rec.lower);
});
      console.log('API recommendations:', data.recommendations);

      // Transform recommendations into outfit format
      const outfits = data.recommendations.map((rec, idx) => {
        const items = [];

        // Add top
        if (rec.top) {
          items.push({
            type: 'Top',
            image: rec.top.image_url,
            name: rec.top.description || 'Top',
            id: rec.top.id,
          });
        }

        if (rec['lower']) {
          items.push({
            type: 'Lower',
            image: rec.lower.image_url,
            name: rec.lower.description || 'Lower',
            id: rec.lower.id,
          });
        }

        // Add bottom
        if (rec.bottom) {
          items.push({
            type: 'Bottom',
            image: rec.bottom.image_url,
            name: rec.bottom.description || 'Bottom',
            id: rec.bottom.id,
          });
        }

        // Add shoes
        if (rec.shoe) {
          items.push({
            type: 'Shoes',
            image: rec.shoe.image_url,
            name: rec.shoe.description || 'Shoes',
            id: rec.shoe.id,
          });
        }

        return {
          id: `outfit-${idx}`,
          items,
          description: `Perfect match with ${(rec.score * 100).toFixed(0)}% compatibility`,
          score: rec.score,
        };
      });

      console.log('Transformed outfits:', outfits);
      return {
        message:
          "Here are some stylish outfit suggestions from your wardrobe! Tap any outfit to see more details.",
        outfits,
      };
    } catch (err) {
      console.error('AI Backend error:', err);
      setError('Unable to generate suggestions. Please try again.');
      return {
        message: `I couldn't generate suggestions for "${prompt}". Please try again or rephrase your request.`,
        outfits: [],
      };
    }
  };

  const sendMessage = async (text) => {
    if (!text?.trim()) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: text.trim(),
    };

    const placeholder = {
      id: `ai-pending-${Date.now()}`,
      sender: 'ai',
      text: 'Looking through your wardrobe...',
      pending: true,
      outfits: [],
    };

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    setMessages((prev) => [...prev, userMessage, placeholder]);
    setInputText('');
    setError(null);
    setIsLoading(true);
    cardAnim.setValue(0);

    console.log('Sending prompt to backend:', userMessage.text);
    const result = await fetchStylistResponse(userMessage.text);

    setMessages((prev) =>
      prev
        .filter((m) => m.id !== placeholder.id)
        .concat({
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: result.message,
          outfits: result.outfits,
          pending: false,
        })
    );

    setIsLoading(false);
  };

  const handleQuickPrompt = (prompt) => {
    sendMessage(prompt);
  };

  const openSaveModal = (outfit, aiMessageId) => {
    setOutfitToSave({ ...outfit, sourceMessageId: aiMessageId });
    setOutfitName('');
    setIsSaving(false);
    setSaveModalVisible(true);
  };

  const saveOutfit = async () => {
    if (!outfitToSave || !outfitName.trim() || isSaving) return;

    setIsSaving(true);
    try {
      const token = "123e4567-e89b-12d3-a456-426614174000";
      const items = outfitToSave.items.map(item => ({
        id: item.id,
        name: item.name,
        description: item.name, // Using name as description
        image_url: typeof item.image === 'string' ? item.image : null,
        category: item.type,
        similarity: outfitToSave.score || 0,
      }));

      const response = await fetch(`${BACKEND_API_URL.replace('/recommend', '')}/outfits/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          user_id: token,
          name: outfitName.trim(),
          items,
          total_score: outfitToSave.score || 0,
          query: messages.find(m => m.id === outfitToSave.sourceMessageId)?.text || '',
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      Alert.alert('Success', 'Outfit saved successfully!');
      setSaveModalVisible(false);
      setOutfitToSave(null);
      setOutfitName('');
    } catch (err) {
      console.error('Save outfit error:', err);
      Alert.alert('Error', 'Failed to save outfit');
    } finally {
      setIsSaving(false);
    }
  };

  const markOutfitAsWorn = (outfitId) => {
    setWornOutfits((prev) => {
      const next = new Set(prev);
      next.add(outfitId);
      return next;
    });
  };

  const shareOutfit = async (outfit) => {
    try {
      const itemsList = outfit.items
        ?.map((i) => `• ${i.type}: ${i.name}`)
        .join('\n') || '';

      const message = `Check out this outfit suggestion!\n\n${outfit.description || 'Stylish look'}\n\n${itemsList}`;

      await Share.share({
        message,
        title: 'Outfit Suggestion',
      });
    } catch (err) {
      console.error('Share error:', err);
    }
  };

  const discardOutfit = (aiMessageId, outfitId) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== aiMessageId) return msg;
        return {
          ...msg,
          outfits: msg.outfits.filter((item) => item.id !== outfitId),
        };
      })
    );
  };

  const regenerateSuggestion = async (aiMessageId) => {
    const previousUserMessage = [...messages]
      .reverse()
      .find((m) => m.sender === 'user');

    if (!previousUserMessage) {
      Alert.alert('No query', 'Send a request first to regenerate.');
      return;
    }

    setIsLoading(true);
    cardAnim.setValue(0);

    const result = await fetchStylistResponse(previousUserMessage.text);
    console.log('Regeneration result:', result);

    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== aiMessageId) return msg;
        return {
          ...msg,
          text: result.message,
          outfits: result.outfits,
        };
      })
    );

    setIsLoading(false);
  };

  const clearChat = () => {
    Alert.alert(
      'Clear Chat',
      'Are you sure you want to clear all messages? This cannot be undone.',
      [
        {
          text: 'Cancel',
          onPress: () => { },
          style: 'cancel',
        },
        {
          text: 'Clear',
          onPress: async () => {
            setMessages([WELCOME_MESSAGE]);
            setSavedOutfits(new Set());
            setWornOutfits(new Set());
          },
          style: 'destructive',
        },
      ]
    );
  };

  const renderOutfitCard = (aiMessageId, outfit) => {
    const outfitKey = `${aiMessageId}-${outfit.id}`;
    const saved = savedOutfits.has(outfitKey);

    return (
      <Animated.View
        key={outfit.id}
        style={[
          styles.outfitCard,
          {
            opacity: cardAnim,
            transform: [
              {
                translateY: cardAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0], // subtle entry
                }),
              },
            ],
          },
        ]}
      >
        {/* Card Preview - Tappable */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setSelectedOutfit({ ...outfit, sourceMessageId: aiMessageId })}
          style={styles.outfitPreview}
        >
          {/* Item Images Row */}
          <View style={styles.outfitItemRow}>
            {outfit.items?.map((item, idx) => (
              <View key={`${item.type}-${idx}`} style={[styles.itemThumbWrapper, { width: `${Math.floor(90 / outfit.items.length)}%` }]}>
                <View style={styles.itemImageContainer}>
                  <Image
                    source={
                      item.image
                        ? typeof item.image === 'string'
                          ? { uri: item.image }
                          : item.image
                        : require('../assets/blazer.avif')
                    }
                    style={styles.itemThumb}
                    resizeMode="cover"
                  />
                </View>
                <Text style={styles.itemLabel} numberOfLines={1}>
                  {item.name || item.type}
                </Text>
              </View>
            ))}
          </View>

          {/* Description */}
          <Text style={styles.outfitDescription} numberOfLines={2}>
            {outfit.description || 'Curated outfit match from your wardrobe'}
          </Text>
        </TouchableOpacity>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            onPress={() => openSaveModal(outfit, aiMessageId)}
            style={styles.actionButton}
          >
            <Ionicons name="heart-outline" size={16} color="#111827" />
            <Text style={styles.actionText}>Save</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => markOutfitAsWorn(outfitKey)}
            style={[styles.actionButton, styles.actionButtonSelect]}
          >
            <Ionicons name="sparkles-outline" size={16} color="#FFFFFF" />
            <Text style={[styles.actionText, { color: '#FFFFFF' }]}>Select</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => shareOutfit(outfit)} style={styles.actionButton}>
            <Ionicons name="share-outline" size={16} color="#111827" />
            <Text style={styles.actionText}>Share</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => discardOutfit(aiMessageId, outfit.id)}
            style={styles.actionButtonDiscard}
          >
            <Ionicons name="close-circle-outline" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <Header />

      {isLoadingChat ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#111827" />
        </View>
      ) : (
        <>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
          >
            <View style={styles.chatContainer}>
              {/* Quick Prompt Chips */}
              <View style={styles.quickPromptContainer}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.quickPromptScroll}
                >
                  {QUICK_PROMPTS.map((prompt) => (
                    <TouchableOpacity
                      key={prompt}
                      style={styles.quickPromptChip}
                      onPress={() => handleQuickPrompt(prompt)}
                    >
                      <Text style={styles.quickPromptText}>{prompt}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Messages Scroll View */}
              <ScrollView
                ref={scrollViewRef}
                style={styles.messagesScroll}
                contentContainerStyle={styles.messagesContent}
                showsVerticalScrollIndicator={false}
              >
                {messages?.map((message) => (
                  <View
                    key={message.id}
                    style={[
                      styles.messageWrapper,
                      message.sender === 'user' ? styles.messageRight : styles.messageLeft,
                    ]}
                  >
                    {/* Message Bubble */}
                    <View
                      style={[
                        styles.messageBubble,
                        message.sender === 'user' ? styles.userBubble : styles.aiBubble,
                      ]}
                    >
                      {message.sender === 'ai' && (
                        <View style={styles.aiAvatar}>
                          <Ionicons name="color-wand" size={14} color="#111827" />
                        </View>
                      )}
                      <Text
                        style={[
                          styles.messageText,
                          message.sender === 'user' ? styles.userText : styles.aiText,
                        ]}
                      >
                        {message.text}
                      </Text>
                    </View>

                    {/* Outfit Cards (AI messages only) */}
                    {message.sender === 'ai' &&
                      Array.isArray(message.outfits) &&
                      message.outfits.length > 0 && (
                        <View style={styles.outfitsContainer}>
                          {message.outfits.map((outfit) => renderOutfitCard(message.id, outfit))}
                        </View>
                      )}
                  </View>
                ))}

                {/* Loading State */}
                {isLoading && (
                  <View style={[styles.messageWrapper, styles.messageLeft]}>
                    <View style={[styles.messageBubble, styles.aiBubble]}>
                      <View style={styles.aiAvatar}>
                        <Ionicons name="color-wand" size={14} color="#111827" />
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <ActivityIndicator color="#111827" size="small" style={{ marginRight: 8 }} />
                        <Text style={[styles.messageText, styles.aiText]}>
                          Curating looks...
                        </Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Error State */}
                {error && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={18} color="#EF4444" />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}
              </ScrollView>
            </View>

            {/* Input Area */}
            <View style={styles.inputBar}>
              <TouchableOpacity
                style={styles.clearIconButton}
                onPress={clearChat}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="refresh-outline" size={22} color="#9CA3AF" />
              </TouchableOpacity>
              <TextInput
                style={styles.input}
                placeholder="Describe your occasion..."
                placeholderTextColor="#9CA3AF"
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={() => sendMessage(inputText)}
                returnKeyType="send"
                editable={!isLoading}
              />
              <TouchableOpacity
                style={[styles.sendButton, isLoading && styles.sendButtonDisabled]}
                onPress={() => sendMessage(inputText)}
                disabled={isLoading || !inputText.trim()}
              >
                <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            {!keyboardVisible && <View style={{ height: 64 }} />}
          </KeyboardAvoidingView>

          {/* Outfit Detail Modal (Bottom Sheet) */}
          <Modal visible={!!selectedOutfit} animationType="slide" transparent>
            <View style={styles.modalOverlay}>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => setSelectedOutfit(null)} activeOpacity={1} />
              <View style={styles.bottomSheetContainer}>
                <View style={styles.dragHandle} />
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Outfit Details</Text>
                  <TouchableOpacity onPress={() => setSelectedOutfit(null)} style={styles.modalCloseIconBtn}>
                    <Ionicons name="close" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalDescription}>
                  {selectedOutfit?.description || 'Perfect outfit from your wardrobe'}
                </Text>
                <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
                  <View style={styles.modalImageColumn}>
                    {selectedOutfit?.items?.map((item) => (
                      <View key={item.type} style={styles.modalItemWrapperVertical}>
                        <View style={styles.modalItemImageContainer}>
                          <Image
                            source={
                              item.image
                                ? typeof item.image === 'string'
                                  ? { uri: item.image }
                                  : item.image
                                : require('../assets/blazer.avif')
                            }
                            style={styles.modalItemImage}
                            resizeMode="cover"
                          />
                        </View>
                        <Text style={styles.modalItemType}>{item.type}</Text>
                        <Text style={styles.modalItemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>

                <View style={styles.modalActionRow}>
                  <TouchableOpacity
                    style={[styles.modalActionBtn, styles.modalCloseBtn]}
                    onPress={() => setSelectedOutfit(null)}
                  >
                    <Text style={styles.modalCloseText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalActionBtn, styles.modalShareBtn]}
                    onPress={() => {
                      markOutfitAsWorn(`${selectedOutfit?.sourceMessageId}-${selectedOutfit?.id}`);
                      shareOutfit(selectedOutfit);
                      setSelectedOutfit(null);
                    }}
                  >
                    <Ionicons name="share-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.modalActionText}>Share</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>

          {/* Save Outfit Modal */}
          <Modal visible={saveModalVisible} animationType="fade" transparent>
            <View style={styles.modalOverlayCenter}>
              <View style={styles.saveModalContainer}>
                <Text style={styles.saveModalTitle}>Save Outfit</Text>
                <Text style={styles.saveModalSubtitle}>Give this outfit a memorable name</Text>
                <TextInput
                  style={styles.saveModalInput}
                  placeholder="e.g. Summer Date Night"
                  placeholderTextColor="#9CA3AF"
                  value={outfitName}
                  onChangeText={setOutfitName}
                  autoFocus
                  editable={!isSaving}
                />
                <View style={styles.saveModalButtons}>
                  <TouchableOpacity
                    style={[styles.saveModalButton, styles.saveModalCancel]}
                    onPress={() => !isSaving && setSaveModalVisible(false)}
                    disabled={isSaving}
                  >
                    <Text style={[styles.saveModalCancelText, isSaving && { opacity: 0.5 }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveModalButton, styles.saveModalSave, isSaving && styles.saveModalSaveDisabled]}
                    onPress={saveOutfit}
                    disabled={!outfitName.trim() || isSaving}
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.saveModalSaveText}>Save Look</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </>
      )}
      {!keyboardVisible && <BottomNavBar activeTab="home" onNavigate={onNavigate} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF', // Clean white background
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  chatContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },

  // Quick Prompts
  quickPromptContainer: {
    marginTop: 12,
    marginBottom: 8,
  },
  quickPromptScroll: {
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  quickPromptChip: {
    backgroundColor: '#F9FAFB', // Light gray
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickPromptText: {
    color: '#374151',
    fontWeight: '500',
    fontSize: 14,
    letterSpacing: 0.2,
  },

  // Messages
  messagesScroll: {
    flex: 1,
  },
  messagesContent: {
    paddingBottom: 24,
    paddingTop: 8,
  },
  messageWrapper: {
    marginBottom: 16,
  },
  messageLeft: {
    alignItems: 'flex-start',
  },
  messageRight: {
    alignItems: 'flex-end',
  },
  messageBubble: {
    maxWidth: '85%',
    padding: 14,
    borderRadius: 20,
    flexDirection: 'row',
  },
  aiBubble: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderBottomLeftRadius: 4,
    // Add soft shadow for premium feel
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  aiAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 2,
  },
  userBubble: {
    backgroundColor: '#111827', // Premium dark
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
    flexShrink: 1,
  },
  aiText: {
    color: '#1F2937',
    fontWeight: '400',
  },
  userText: {
    color: '#F9FAFB',
    fontWeight: '400',
  },

  // Outfits Container
  outfitsContainer: {
    marginTop: 12,
    width: '100%',
  },
  outfitCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  outfitPreview: {
    marginBottom: 12,
  },
  outfitItemRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  itemThumbWrapper: {
    alignItems: 'center',
    flex: 1,
    marginBottom: 12,
  },
  itemImageContainer: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  itemThumb: {
    width: '100%',
    height: '100%',
  },
  itemLabel: {
    marginTop: 8,
    fontSize: 12,
    textAlign: 'center',
    color: '#4B5563',
    fontWeight: '500',
  },
  outfitDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
    fontWeight: '400',
    lineHeight: 20,
  },

  // Action Buttons
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    flex: 1,
    gap: 4,
  },
  actionButtonSelect: {
    backgroundColor: '#111827',
  },
  actionButtonDiscard: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
  },

  // Input Area
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  clearIconButton: {
    padding: 8,
    marginRight: 4,
  },
  input: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    color: '#111827',
    marginRight: 10,
    fontSize: 15,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#111827',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sendButtonDisabled: {
    backgroundColor: '#E5E7EB',
    shadowOpacity: 0,
  },

  // Error State
  errorBox: {
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    padding: 12,
    marginVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  bottomSheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -5 },
    elevation: 20,
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  modalCloseIconBtn: {
    padding: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
  },
  modalDescription: {
    color: '#6B7280',
    fontSize: 15,
    marginBottom: 24,
    lineHeight: 22,
  },
  modalScrollView: {
    maxHeight: 450,
    marginBottom: 24,
  },
  modalImageColumn: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
  },
  modalItemWrapperVertical: {
    alignItems: 'center',
    width: '55%',
  },
  modalItemImageContainer: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  modalItemImage: {
    width: '100%',
    height: '100%',
  },
  modalItemType: {
    marginTop: 12,
    fontSize: 11,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modalItemName: {
    marginTop: 4,
    fontSize: 14,
    color: '#1F2937',
    textAlign: 'center',
    fontWeight: '600',
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modalActionBtn: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  modalShareBtn: {
    backgroundColor: '#111827',
  },
  modalActionText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
  modalCloseBtn: {
    backgroundColor: '#F3F4F6',
  },
  modalCloseText: {
    color: '#4B5563',
    fontWeight: '600',
    fontSize: 16,
  },

  // Save Modal Center
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  saveModalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  saveModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  saveModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  saveModalInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    marginBottom: 24,
    color: '#111827',
  },
  saveModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  saveModalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveModalCancel: {
    backgroundColor: '#F3F4F6',
  },
  saveModalCancelText: {
    color: '#4B5563',
    fontSize: 15,
    fontWeight: '600',
  },
  saveModalSave: {
    backgroundColor: '#111827',
  },
  saveModalSaveDisabled: {
    backgroundColor: '#E5E7EB',
  },
  saveModalSaveText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});

export default AIStylistScreen;
