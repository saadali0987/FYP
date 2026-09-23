import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Image, Modal } from 'react-native';
import { useAuth, useUser } from '@clerk/clerk-expo';

const Header = () => {
    const { signOut } = useAuth();
    const { user } = useUser();
    const [showMenu, setShowMenu] = useState(false);
    const [showLogoutModal, setShowLogoutModal] = useState(false);

    const handleLogoutPress = () => {
        setShowMenu(false);
        // Small delay to ensure menu closes before modal opens
        setTimeout(() => {
            setShowLogoutModal(true);
        }, 100);
    };

    const handleConfirmLogout = async () => {
        setShowLogoutModal(false);
        try {
            await signOut();
        } catch (err) {
            console.error('Sign out error:', err);
        }
    };

    const handleCancelLogout = () => {
        setShowLogoutModal(false);
    };

    // Get user's first name initial or first letter of email
    const getUserInitial = () => {
        if (user?.firstName) {
            return user.firstName.charAt(0).toUpperCase();
        }
        if (user?.emailAddresses?.[0]?.emailAddress) {
            return user.emailAddresses[0].emailAddress.charAt(0).toUpperCase();
        }
        return 'U';
    };

    const profileImageUrl = user?.imageUrl;

    return (
        <>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>AI Curated Wardrobe</Text>

                {/* Profile Avatar */}
                <TouchableOpacity
                    style={styles.profileButton}
                    onPress={() => setShowMenu(!showMenu)}
                >
                    {profileImageUrl ? (
                        <Image source={{ uri: profileImageUrl }} style={styles.profileImage} />
                    ) : (
                        <View style={styles.profileInitial}>
                            <Text style={styles.profileInitialText}>{getUserInitial()}</Text>
                        </View>
                    )}
                </TouchableOpacity>

                {/* Dropdown Menu */}
                {showMenu && (
                    <View style={styles.menuContainer}>
                        <TouchableOpacity style={styles.menuItem} onPress={handleLogoutPress}>
                            <Text style={styles.menuItemText}>Sign Out</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Logout Confirmation Modal */}
            <Modal
                visible={showLogoutModal}
                transparent={true}
                animationType="fade"
                onRequestClose={handleCancelLogout}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={handleCancelLogout}
                >
                    <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
                        {/* Icon */}
                        <View style={styles.modalIconContainer}>
                            <Text style={styles.modalIcon}>👋</Text>
                        </View>

                        {/* Title */}
                        <Text style={styles.modalTitle}>Sign Out?</Text>

                        {/* Message */}
                        <Text style={styles.modalMessage}>
                            Are you sure you want to sign out of your account?
                        </Text>

                        {/* Buttons */}
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.cancelButton}
                                onPress={handleCancelLogout}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.confirmButton}
                                onPress={handleConfirmLogout}
                            >
                                <Text style={styles.confirmButtonText}>Sign Out</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    header: {
        backgroundColor: '#DC143C',
        paddingTop: Platform.OS === 'ios' ? 50 : 70,
        paddingBottom: 15,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
    profileButton: {
        position: 'absolute',
        right: 20,
        top: Platform.OS === 'ios' ? 50 : 60,
        bottom: 15,
        justifyContent: 'center',
    },
    profileImage: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    profileInitial: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    profileInitialText: {
        color: '#DC143C',
        fontSize: 16,
        fontWeight: 'bold',
    },
    menuContainer: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 90 : 100,
        right: 20,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        minWidth: 120,
    },
    menuItem: {
        padding: 12,
    },
    menuItemText: {
        fontSize: 14,
        color: '#DC143C',
        fontWeight: '600',
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 32,
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    modalIconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#FFF5F5',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    modalIcon: {
        fontSize: 32,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#000000',
        marginBottom: 12,
        textAlign: 'center',
    },
    modalMessage: {
        fontSize: 16,
        color: '#666666',
        textAlign: 'center',
        marginBottom: 28,
        lineHeight: 22,
    },
    modalButtons: {
        flexDirection: 'row',
        width: '100%',
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        backgroundColor: '#F5F5F5',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666666',
    },
    confirmButton: {
        flex: 1,
        backgroundColor: '#DC143C',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        shadowColor: '#DC143C',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    confirmButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
});

export default Header;
