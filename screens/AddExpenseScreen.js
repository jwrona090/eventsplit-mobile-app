// ====================================================================
// screens/AddExpenseScreen.js (FINALNA WERSJA UI/UX)
// ====================================================================

import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TextInput, Button, Alert, ActivityIndicator, ScrollView, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import { Picker } from '@react-native-picker/picker'; 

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

export default function AddExpenseScreen({ navigation }) {
    const route = useRoute();
    const { eventId, eventName } = route.params;
    
    // STANY (LOGIKA ZACHOWANA)
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [participants, setParticipants] = useState([]);
    const [payerId, setPayerId] = useState(''); 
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
        
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
            setPayerId(sessionData.session.user.id);
        }

        setLoading(false);
    }, [eventId]);

    useEffect(() => {
        fetchParticipants();
    }, [fetchParticipants]);

    // LOGIKA DODAWANIA WYDATKU (ZACHOWANA)
    async function handleAddExpense() {
        const numericAmount = parseFloat(amount.replace(',', '.'));

        if (!title.trim() || isNaN(numericAmount) || numericAmount <= 0 || !payerId) {
            Alert.alert('Błąd', 'Wszystkie pola muszą być poprawnie wypełnione.');
            return;
        }

        setLoading(true);

        try {
            // 1. Dodaj główny wydatek
            const { data: expenseData, error: expenseError } = await supabase
                .from('expenses')
                .insert({ event_id: eventId, title: title, amount: numericAmount, payer_id: payerId, })
                .select().single();
            if (expenseError) throw expenseError;

            // 2. Podziel wydatek równo
            const totalParticipants = participants.length;
            const shareAmount = numericAmount / totalParticipants;
            
            const sharesToInsert = participants.map(p => ({
                expense_id: expenseData.id,
                user_id: p.id,
                share_amount: shareAmount,
            }));

            // 3. Dodaj udziały
            const { error: sharesError } = await supabase.from('expense_shares').insert(sharesToInsert);
            if (sharesError) throw sharesError;

            Alert.alert('Sukces', 'Wydatek został pomyślnie dodany i podzielony!');
            navigation.goBack(); 

        } catch (error) {
            Alert.alert('Błąd', error.message);
        } finally {
            setLoading(false);
        }
    }

    if (loading) {
        return <View style={styles.centerContainer}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    }

    // Obliczanie udziału
    const shareAmountText = participants.length > 0 && parseFloat(amount.replace(',', '.')) > 0
        ? (parseFloat(amount.replace(',', '.') || 0) / participants.length).toFixed(2)
        : '0.00';

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <ScrollView contentContainerStyle={styles.contentContainer}>
                <Text style={styles.header}>Nowy wydatek w: {eventName}</Text>

                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Podstawowe dane</Text>
                    
                    <TextInput
                        style={styles.input}
                        onChangeText={setTitle}
                        value={title}
                        placeholder="Tytuł (np. Obiad, Nocleg)"
                        placeholderTextColor={COLORS.lightText}
                    />

                    <TextInput
                        style={styles.input}
                        onChangeText={setAmount}
                        value={amount}
                        placeholder="Kwota (PLN)"
                        placeholderTextColor={COLORS.lightText}
                        keyboardType="numeric"
                    />
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Płatnik i podział</Text>
                    
                    <Text style={styles.label}>Kto zapłacił całą kwotę (Płatnik):</Text>
                    <View style={styles.pickerContainer}>
                        <Picker
                            selectedValue={payerId}
                            onValueChange={(itemValue) => setPayerId(itemValue)}
                            style={styles.picker}
                        >
                            {participants.map((p) => (
                                <Picker.Item key={p.id} label={p.name} value={p.id} />
                            ))}
                        </Picker>
                    </View>

                    <View style={styles.shareSummary}>
                        <Text style={styles.shareText}>
                            Podział: **Równo** na {participants.length} osób
                        </Text>
                        <Text style={styles.shareAmount}>
                            ~ {shareAmountText} PLN/osobę
                        </Text>
                    </View>
                </View>
                
                <TouchableOpacity 
                    style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                    onPress={handleAddExpense} 
                    disabled={loading}
                >
                    <Text style={styles.saveButtonText}>
                        {loading ? "ZAPISYWANIE..." : "ZAPISZ WYDATEK"}
                    </Text>
                </TouchableOpacity>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    contentContainer: {
        padding: 20,
    },
    header: {
        fontSize: 24,
        fontWeight: '800',
        marginBottom: 30,
        textAlign: 'center',
        color: COLORS.text,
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
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 10,
        color: COLORS.primary,
    },
    input: {
        borderWidth: 1,
        borderColor: COLORS.inputBorder,
        padding: 12,
        borderRadius: 8,
        marginBottom: 15,
        backgroundColor: '#fff',
        fontSize: 16,
        color: COLORS.text,
    },
    label: {
        fontSize: 14,
        color: COLORS.lightText,
        marginBottom: 5,
    },
    pickerContainer: {
        borderWidth: 1,
        borderColor: COLORS.inputBorder,
        borderRadius: 8,
        marginBottom: 15,
        backgroundColor: COLORS.card,
        height: 50,
        justifyContent: 'center',
        overflow: 'hidden',
    },
    picker: {
        width: '100%',
        height: 50,
    },
    shareSummary: {
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: COLORS.inputBorder,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    shareText: {
        fontSize: 15,
        color: COLORS.text,
    },
    shareAmount: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.secondary,
    },
    saveButton: {
        backgroundColor: COLORS.secondary,
        borderRadius: 10,
        paddingVertical: 15,
        alignItems: 'center',
        marginTop: 10,
    },
    saveButtonDisabled: {
        backgroundColor: COLORS.lightText,
    },
    saveButtonText: {
        color: COLORS.card,
        fontWeight: 'bold',
        fontSize: 16,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.background,
    },
});