import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, PermissionsAndroid, Platform } from 'react-native';
import messaging from '@react-native-firebase/messaging';

const App = () => {
    const [fcmToken, setFcmToken] = useState<string>('');

    useEffect(() => {
        requestUserPermission();
        setupNotificationHandlers();
    }, []);

    // Request notification permissions
    const requestUserPermission = async () => {
        try {
            if (Platform.OS === 'android') {
                if (Platform.Version >= 33) {
                    const granted = await PermissionsAndroid.request(
                        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
                    );
                    if (granted === PermissionsAndroid.RESULTS.GRANTED) {
                        console.log('✅ Notification permission granted');
                        getFCMToken();
                    } else {
                        console.log('❌ Notification permission denied');
                    }
                } else {
                    // For Android < 13, no runtime permission needed
                    getFCMToken();
                }
            } else {
                // iOS
                const authStatus = await messaging().requestPermission();
                const enabled =
                    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
                    authStatus === messaging.AuthorizationStatus.PROVISIONAL;

                if (enabled) {
                    console.log('✅ iOS Notification permission granted:', authStatus);
                    getFCMToken();
                } else {
                    console.log('❌ iOS Notification permission denied');
                }
            }
        } catch (error) {
            console.error('Error requesting notification permission:', error);
        }
    };

    // Get FCM token
    const getFCMToken = async () => {
        try {
            const token = await messaging().getToken();
            console.log('📱 FCM Token:', token);
            console.log('');
            console.log('════════════════════════════════════════');
            console.log('Copy this token to send test notifications:');
            console.log(token);
            console.log('════════════════════════════════════════');
            console.log('');
            setFcmToken(token);
        } catch (error) {
            console.error('Error getting FCM token:', error);
        }
    };

    // Setup notification handlers
    const setupNotificationHandlers = () => {
        // Foreground message handler
        const unsubscribe = messaging().onMessage(async remoteMessage => {
            console.log('🔔 Foreground Notification:', remoteMessage);

            Alert.alert(
                remoteMessage.notification?.title || 'New Notification',
                remoteMessage.notification?.body || 'You have a new message',
                [{ text: 'OK' }]
            );
        });

        // Background/Quit state message handler
        messaging().setBackgroundMessageHandler(async remoteMessage => {
            console.log('🔔 Background Notification:', remoteMessage);
        });

        // Notification tap handler (when app is in background/quit)
        messaging().onNotificationOpenedApp(remoteMessage => {
            console.log('🔔 Notification opened app from background:', remoteMessage);
        });

        // Check if app was opened from a notification (quit state)
        messaging()
            .getInitialNotification()
            .then(remoteMessage => {
                if (remoteMessage) {
                    console.log('🔔 Notification opened app from quit state:', remoteMessage);
                }
            });

        // Token refresh handler
        messaging().onTokenRefresh(token => {
            console.log('🔄 FCM Token refreshed:', token);
            setFcmToken(token);
        });

        return unsubscribe;
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Firebase Notifications</Text>
            <Text style={styles.label}>Status:</Text>
            <Text style={styles.status}>
                {fcmToken ? '✅ Ready to receive notifications' : '⏳ Initializing...'}
            </Text>
            {fcmToken && (
                <>
                    <Text style={styles.label}>FCM Token:</Text>
                    <Text style={styles.token} selectable>
                        {fcmToken}
                    </Text>
                    <Text style={styles.instruction}>
                        Copy the FCM token from console logs and paste it in Firebase Console
                        → Cloud Messaging → Send test message
                    </Text>
                </>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#f5f5f5',
        justifyContent: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        textAlign: 'center',
        color: '#333',
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        marginTop: 15,
        marginBottom: 5,
        color: '#666',
    },
    status: {
        fontSize: 16,
        color: '#4CAF50',
        marginBottom: 10,
    },
    token: {
        fontSize: 12,
        backgroundColor: '#fff',
        padding: 10,
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ddd',
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    instruction: {
        fontSize: 14,
        color: '#888',
        marginTop: 15,
        fontStyle: 'italic',
        textAlign: 'center',
    },
});

export default App;