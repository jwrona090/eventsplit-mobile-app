// === PLIK: screens/HomeScreen.js ===

import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, Button, Alert, FlatList, TouchableOpacity, ActivityIndicator, SafeAreaView } from 'react-native';
import { supabase } from '../lib/supabase';
import { MaterialIcons } from '@expo/vector-icons';

const COLORS = {
    primary: '#007AFF', 
    secondary: '#28A745',
    background: '#F8F9FA', 
    text: '#343A40',
    lightText: '#6C757D',
    card: '#FFFFFF',
    danger: '#DC3545',
};

export default function HomeScreen({ navigation, session }) {
  const [eventName, setEventName] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  // POBIERANIE WYDARZEŃ
  useEffect(() => {
    fetchUserEvents();
  }, []);

  async function fetchUserEvents() {
    if (!session?.user?.id) return;
    setListLoading(true);
    const { data: participants, error } = await supabase
      .from('event_participants')
      .select('events(*)')
      .eq('user_id', session.user.id);

    if (error) {
      Alert.alert('Błąd', 'Nie udało się pobrać wydarzeń.');
    } else {
      const userEvents = participants
        .map(p => p.events)
        .filter(e => e !== null);
      setEvents(userEvents);
    }
    setListLoading(false);
  }

  // LOGIKA TWORZENIA WYDARZEŃ ZOSTAŁA ZACHOWANA 1:1
  async function handleCreateEvent() {
    if (!eventName.trim() || !session?.user?.id) return;
    setLoading(true);
    try {
      // 1. Wstawienie nowego wydarzenia
      const { data: newEvent } = await supabase
        .from('events')
        .insert({ name: eventName, owner_id: session.user.id })
        .select('id')
        .single();

      // 2. Dodanie twórcy jako uczestnika
      await supabase
        .from('event_participants')
        .insert({
          event_id: newEvent.id,
          user_id: session.user.id,
          role: 'admin',
        });
      
      Alert.alert('Sukces', `Utworzono wydarzenie: ${eventName}`);
      setEventName('');
      fetchUserEvents(); // Odświeżenie listy
    } catch (error) {
      Alert.alert('Błąd tworzenia', 'Wystąpił błąd podczas transakcji.');
    } finally {
      setLoading(false);
    }
  }
  
  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  // NAWIGACJA
  const navigateToTasks = (eventId, eventName) => {
    navigation.navigate('Tasks', { eventId, eventName });
  };


  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.mainContainer}>
        
        {/* NAGŁÓWEK I WYLGOOWANIE */}
        <View style={styles.headerContainer}>
            <Text style={styles.headerTitle}>Twoje Wydarzenia</Text>
            <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
                <MaterialIcons name="logout" size={24} color={COLORS.danger} />
            </TouchableOpacity>
        </View>

        {/* Moduł Tworzenia Wydarzeń (Card) */}
        <View style={styles.createCard}>
            <Text style={styles.createTitle}>Stwórz Nowe</Text>
            <View style={styles.createInputGroup}>
                <TextInput 
                    style={styles.input} 
                    onChangeText={setEventName} 
                    value={eventName} 
                    placeholder="Nazwa nowego wydarzenia" 
                    placeholderTextColor={COLORS.lightText}
                />
                <Button 
                    title={loading ? "Ładuję..." : "UTWÓRZ"} 
                    onPress={handleCreateEvent} 
                    disabled={loading} 
                    color={COLORS.secondary}
                />
            </View>
        </View>

        {/* Lista Wydarzeń */}
        <Text style={styles.listTitle}>Aktywne Projekty</Text>
        
        {listLoading ? (
             <ActivityIndicator style={{marginTop: 20}} size="large" color={COLORS.primary} />
        ) : (
            <FlatList
                data={events}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                <TouchableOpacity 
                    style={styles.eventItem} 
                    onPress={() => navigateToTasks(item.id, item.name)}
                >
                    <MaterialIcons name="calendar-today" size={24} color={COLORS.primary} style={styles.icon} />
                    <Text style={styles.eventName}>{item.name}</Text>
                    <MaterialIcons name="chevron-right" size={28} color={COLORS.lightText} />
                </TouchableOpacity>
                )}
                ListEmptyComponent={!listLoading && <Text style={styles.emptyText}>Brak aktywnych wydarzeń. Utwórz nowe!</Text>}
            />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  mainContainer: { flex: 1, paddingHorizontal: 20 },
  
  // NAGŁÓWEK
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    marginBottom: 20,
  },
  headerTitle: { 
    fontSize: 24, 
    fontWeight: '800', 
    color: COLORS.text 
  },
  signOutButton: {
    padding: 5,
  },

  // KARTA TWORZENIA
  createCard: {
    backgroundColor: COLORS.card,
    padding: 15,
    borderRadius: 12,
    marginBottom: 25,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  createTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: COLORS.lightText,
  },
  createInputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: { 
    flex: 1,
    height: 44, 
    borderColor: COLORS.inputBorder, 
    borderWidth: 1, 
    marginRight: 10, 
    paddingHorizontal: 12, 
    borderRadius: 8,
    backgroundColor: '#fff',
  },

  // LISTA WYDARZEŃ
  listTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    color: COLORS.text,
  },
  eventItem: { 
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15, 
    backgroundColor: COLORS.card, 
    borderRadius: 8, 
    marginBottom: 10,
    // Cień dla elementów listy
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  icon: {
    marginRight: 15,
  },
  eventName: { 
    fontSize: 16, 
    fontWeight: '600',
    flex: 1,
    color: COLORS.text,
  },
  emptyText: { textAlign: 'center', marginTop: 30, color: COLORS.lightText },
});