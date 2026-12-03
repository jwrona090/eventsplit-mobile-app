// ====================================================================
// screens/RemoveParticipantScreen.js (MODERN UI/UX)
// ====================================================================

import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, FlatList, Button, Alert, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import { MaterialIcons } from '@expo/vector-icons'; // <--- POPRAWNY IMPORT

const COLORS = {
    primary: '#007AFF',
    secondary: '#28A745',
    background: '#F8F9FA',
    text: '#343A40',
    lightText: '#6C757D',
    card: '#FFFFFF',
    danger: '#DC3545',
    inputBorder: '#CED4DA',
    shadow: '#000000',
};

export default function RemoveParticipantScreen() {
    const route = useRoute();
    const navigation = useNavigation();
    const { eventId, eventName } = route.params;

    // STANY (LOGIKA ZACHOWANA)
    const [participants, setParticipants] = useState([]);
    const [loading, setLoading] = useState(true);

    // LOGIKA FETCH PARTICIPANTS (ZACHOWANA)
    const fetchParticipants = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('event_participants')
            .select(`user_id, user_details:users!event_participants_user_id_fkey (username)`)
            .eq('event_id', eventId);
    
        if (error) {
            console.error("BŁĄD POBIERANIA UCZESTNIKÓW:", error.message);
            Alert.alert('Błąd', 'Nie można pobrać listy uczestników.');
            setLoading(false);
            return;
        }
        
        const formattedParticipants = data.map(p => ({
            id: p.user_id,
            name: p.user_details?.[0]?.username || p.user_details?.username || p.user_id.substring(0, 8), 
        }));

        setParticipants(formattedParticipants);
        setLoading(false);
    }, [eventId]);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
             fetchParticipants();
        });
        return unsubscribe;

    }, [fetchParticipants, navigation]);

    // LOGIKA USUWANIA UCZESTNIKA (ZACHOWANA)
    const handleRemove = async (userId, userName) => {
        const { data: sessionData } = await supabase.auth.getSession();
        const currentUserId = sessionData.session?.user?.id;

        if (userId === currentUserId) {
            Alert.alert("Błąd", "Nie możesz usunąć samego siebie.");
            return;
        }
        
        Alert.alert(
            "Potwierdzenie usunięcia",
            `Czy na pewno chcesz usunąć ${userName}?`,
            [
                { text: "Anuluj", style: "cancel" },
                {
                    text: "Usuń",
                    onPress: async () => {
                        setLoading(true);
                        try {
                            // 1. Pobierz ID wszystkich wydatków przypisanych do tego wydarzenia
                            const { data: eventExpenses } = await supabase
                                .from('expenses')
                                .select('id')
                                .eq('event_id', eventId);

                            const expenseIds = eventExpenses?.map(e => e.id) || [];

                            if (expenseIds.length > 0) {
                                // 2. Usuń udziały (shares) użytkownika tylko dla tych wydatków
                                await supabase
                                    .from('expense_shares')
                                    .delete()
                                    .eq('user_id', userId)
                                    .in('expense_id', expenseIds);
                            }
                            
                            // 3. Usuń zadania
                            await supabase.from('tasks').delete().eq('assignee_id', userId).eq('event_id', eventId);

                            // 4. Usuń uczestnika z wydarzenia
                            const { error: participantError } = await supabase
                                .from('event_participants')
                                .delete()
                                .eq('event_id', eventId)
                                .eq('user_id', userId);

                            if (participantError) throw participantError;

                            Alert.alert('Sukces', `${userName} został usunięty.`);
                            fetchParticipants();
                            navigation.navigate('Tasks', { eventId, eventName, refreshKey: Date.now() });

                        } catch (error) {
                            Alert.alert('Błąd usuwania', error.message);
                            setLoading(false);
                        }
                    },
                    style: 'destructive'
                }
            ]
        );
    };

    const renderParticipant = ({ item }) => {
        const isCurrentUser = item.id === supabase.auth.getSession().then(s => s.data.session?.user.id);
        
        return (
            <View style={styles.participantItem}>
                <View style={styles.participantInfo}>
                    <MaterialIcons name="person" size={24} color={COLORS.primary} style={{marginRight: 10}} />
                    <Text style={styles.participantName}>{item.name.toUpperCase()}</Text>
                    {isCurrentUser && <Text style={styles.tag}>TY</Text>}
                </View>
                
                <TouchableOpacity 
                    onPress={() => handleRemove(item.id, item.name)} 
                    style={styles.removeButton}
                    disabled={isCurrentUser || loading}
                >
                    <MaterialIcons 
                        name="remove-circle-outline" 
                        size={24} 
                        color={isCurrentUser ? COLORS.lightText : COLORS.danger} 
                    />
                </TouchableOpacity>
            </View>
        );
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <View style={styles.container}>
                <Text style={styles.header}>Uczestnicy wydarzenia: {eventName}</Text>
                
                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={{marginTop: 30}} />
                ) : (
                    <FlatList
                        data={participants}
                        keyExtractor={(item) => item.id}
                        renderItem={renderParticipant}
                        style={styles.list}
                        ListEmptyComponent={<Text style={styles.emptyText}>Brak uczestników (tylko Ty).</Text>}
                    />
                )}
                
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Text style={styles.backButtonText}>ZAKOŃCZ ZARZĄDZANIE</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: COLORS.background },
    header: { 
        fontSize: 18, 
        fontWeight: 'bold', 
        marginBottom: 20, 
        textAlign: 'center', 
        color: COLORS.text 
    },
    list: { flex: 1, marginBottom: 20, marginTop: 10 },
    participantItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        backgroundColor: COLORS.card,
        marginBottom: 10,
        borderRadius: 8,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    participantInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    participantName: { 
        fontSize: 16, 
        fontWeight: '600',
        color: COLORS.text,
    },
    tag: {
        marginLeft: 10,
        backgroundColor: COLORS.inputBorder,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 5,
        fontSize: 12,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    removeButton: { padding: 5 },
    emptyText: { textAlign: 'center', color: COLORS.lightText, marginTop: 20 },
    
    backButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 10,
        paddingVertical: 15,
        alignItems: 'center',
    },
    backButtonText: {
        color: COLORS.card,
        fontWeight: 'bold',
        fontSize: 16,
    },
});