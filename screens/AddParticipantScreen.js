// ====================================================================
// screens/AddParticipantScreen.js (FINALNA KOREKTA IMPORTU I UI)
// ====================================================================

import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, Button, Alert, ActivityIndicator, TouchableOpacity, SafeAreaView } from 'react-native';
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
    inputBorder: '#CED4DA',
    shadow: '#000000',
    danger: '#DC3545',
};

export default function AddParticipantScreen() {
    const route = useRoute();
    const navigation = useNavigation();
    const { eventId, eventName, onGoBack } = route.params;

    // STANY (LOGIKA ZACHOWANA)
    const [email, setEmail] = useState('');
    const [foundUser, setFoundUser] = useState(null);
    const [loading, setLoading] = useState(false);

    // LOGIKA WYSZUKIWANIA (ZACHOWANA)
    const handleSearch = async () => {
        if (!email.trim()) {
            Alert.alert('Błąd', 'Wpisz adres e-mail, aby szukać.');
            return;
        }

        setLoading(true);
        setFoundUser(null);

        try {
            // 1. Wyszukaj użytkownika
            const { data, error } = await supabase
                .from('users')
                .select('id, username')
                .eq('email', email.trim().toLowerCase())
                .single();

            if (error && error.code !== 'PGRST116') { throw error; }

            if (data) {
                // 2. Sprawdź, czy jest już w wydarzeniu
                const { data: existing, error: existingError } = await supabase
                    .from('event_participants')
                    .select('user_id')
                    .eq('event_id', eventId)
                    .eq('user_id', data.id);
                
                if (existingError) throw existingError;

                if (existing && existing.length > 0) {
                    Alert.alert('Błąd', `Użytkownik ${data.username} jest już uczestnikiem wydarzenia.`);
                } else {
                    setFoundUser(data);
                }
            } else {
                Alert.alert('Brak użytkownika', 'Nie znaleziono użytkownika o podanym adresie email. Upewnij się, że jest zarejestrowany.');
            }

        } catch (error) {
            Alert.alert('Błąd wyszukiwania', error.message);
        } finally {
            setLoading(false);
        }
    };

    // LOGIKA DODAWANIA UCZESTNIKA (ZACHOWANA)
    const handleAddParticipant = async () => {
        if (!foundUser) return;
        setLoading(true);

        try {
            // Wstawiamy tylko event_id i user_id
            const { error } = await supabase.from('event_participants').insert({ event_id: eventId, user_id: foundUser.id });
            if (error) throw error;

            Alert.alert('Sukces', `${foundUser.username} został pomyślnie dodany.`);
            
            if (onGoBack) onGoBack(); // Odświeżenie listy na TaskScreen

            setFoundUser(null);
            setEmail('');

        } catch (error) {
            if (error.code === '23505') {
                 Alert.alert('Błąd', 'Ten użytkownik jest już uczestnikiem wydarzenia.');
            } else {
                 Alert.alert('Błąd dodawania', error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <View style={styles.container}>
                <Text style={styles.header}>Dodaj Uczestnika do:</Text>
                <Text style={styles.eventName}>{eventName}</Text>

                {/* Sekcja Wyszukiwania */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Wyszukaj po adresie e-mail</Text>
                    <View style={styles.searchSection}>
                        <TextInput
                            style={styles.input}
                            onChangeText={setEmail}
                            value={email}
                            placeholder="Wpisz e-mail użytkownika"
                            placeholderTextColor={COLORS.lightText}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                        <TouchableOpacity 
                            style={styles.searchButton}
                            onPress={handleSearch} 
                            disabled={loading || email.trim() === ''}
                        >
                            <MaterialIcons name="search" size={24} color={COLORS.card} />
                        </TouchableOpacity>
                    </View>
                </View>

                {loading && <ActivityIndicator size="large" color={COLORS.primary} style={styles.loading} />}

                {/* Sekcja Wyników i Dodawania */}
                {foundUser && (
                    <View style={styles.resultCard}>
                        <Text style={styles.resultTitle}>Znaleziono Użytkownika:</Text>
                        <View style={styles.resultContainer}>
                            <MaterialIcons name="person" size={24} color={COLORS.text} />
                            <Text style={styles.resultText}>{foundUser.username.toUpperCase()}</Text>
                            
                            <TouchableOpacity
                                style={styles.addButton}
                                onPress={handleAddParticipant} 
                                disabled={loading}
                            >
                                <Text style={styles.addButtonText}>DODAJ</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
                
                <View style={styles.backButtonContainer}>
                    <Button title="Wróć" onPress={() => navigation.goBack()} color={COLORS.lightText} />
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: COLORS.background },
    header: { 
        fontSize: 18, 
        fontWeight: '500', 
        textAlign: 'center',
        color: COLORS.lightText,
    },
    eventName: {
        fontSize: 24,
        fontWeight: '800',
        marginBottom: 30,
        textAlign: 'center',
        color: COLORS.primary,
    },
    card: {
        backgroundColor: COLORS.card,
        padding: 15,
        borderRadius: 12,
        marginBottom: 20,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    resultCard: {
        padding: 20,
        borderLeftColor: COLORS.secondary,
        borderLeftWidth: 5,
        backgroundColor: COLORS.card,
        borderRadius: 12,
        marginBottom: 20,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 10,
        color: COLORS.text,
    },
    resultTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 10,
        color: COLORS.secondary,
    },
    searchSection: { flexDirection: 'row', alignItems: 'center' },
    input: {
        flex: 1,
        borderWidth: 1,
        borderColor: COLORS.inputBorder,
        padding: 12,
        borderRadius: 8,
        marginRight: 10,
        backgroundColor: COLORS.card,
    },
    searchButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 8,
        padding: 12,
    },
    loading: { marginVertical: 20 },
    resultContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
    },
    resultText: { fontSize: 18, fontWeight: '700', marginLeft: 10, flex: 1, color: COLORS.text },
    addButton: {
        backgroundColor: COLORS.secondary,
        borderRadius: 8,
        paddingVertical: 10,
        paddingHorizontal: 15,
    },
    addButtonText: {
        color: COLORS.card,
        fontWeight: 'bold',
    },
    backButtonContainer: {
        marginTop: 20,
    }
});