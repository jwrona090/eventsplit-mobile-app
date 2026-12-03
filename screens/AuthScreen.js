// === PLIK: screens/AuthScreen.js ===

import { useState } from 'react';
import { StyleSheet, View, TextInput, Button, Alert, Text, TouchableOpacity, ScrollView, SafeAreaView } from 'react-native';
import { supabase } from '../lib/supabase';
import { MaterialIcons } from '@expo/vector-icons';

// Definicja kolorów dla spójności
const COLORS = {
    primary: '#007AFF', // Nowoczesny niebieski
    background: '#F8F9FA', // Jasne tło
    text: '#343A40',
    inputBorder: '#CED4DA',
    shadow: '#000000',
};

export default function AuthScreen({ setSession }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(''); 
  const [loading, setLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  // LOGIKA ZNAJDUJĄCA SIĘ PONIŻEJ ZOSTAŁA ZACHOWANA 1:1
  async function signUp() {
    if (!email || !password || !username) {
        Alert.alert('Błąd', 'Wszystkie pola są wymagane.');
        return;
    }
    setLoading(true);
    
    const {
      data: { session },
      error,
    } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          username: username, 
        },
      },
    });

    if (error) {
        Alert.alert('Błąd rejestracji', error.message);
    } else {
        if (session) {
            setSession(session);
        } else {
            Alert.alert(
                'Weryfikacja e-mail', 
                'Konto zostało utworzone! Sprawdź swoją skrzynkę, aby potwierdzić adres e-mail i móc się zalogować.'
            );
            setIsRegistering(false);
            setUsername('');
            setEmail('');
            setPassword('');
        }
    }
    setLoading(false);
  }

  async function signInWithEmail() {
    setLoading(true);
    const {
      data: { session },
      error,
    } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) Alert.alert('Błąd logowania', error.message);
    if (session) {
      setSession(session);
    }
    setLoading(false);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
        <ScrollView contentContainerStyle={styles.container}>
            <View style={styles.header}>
                <MaterialIcons name="paid" size={64} color={COLORS.primary} />
                <Text style={styles.title}>EventSplit</Text>
                <Text style={styles.subtitle}>{isRegistering ? 'Stwórz nowe konto' : 'Zaloguj się do aplikacji'}</Text>
            </View>

            {isRegistering && (
                <TextInput
                style={styles.input}
                onChangeText={setUsername}
                value={username}
                placeholder="Nazwa użytkownika" 
                placeholderTextColor={COLORS.inputBorder}
                autoCapitalize={'none'}
                />
            )}

            <TextInput
            style={styles.input}
            onChangeText={setEmail}
            value={email}
            placeholder="Adres e-mail"
            placeholderTextColor={COLORS.inputBorder}
            autoCapitalize={'none'}
            keyboardType="email-address"
            />
            <TextInput
            style={styles.input}
            onChangeText={setPassword}
            value={password}
            secureTextEntry={true}
            placeholder="Hasło"
            placeholderTextColor={COLORS.inputBorder}
            autoCapitalize={'none'}
            />

            <View style={styles.buttonContainer}>
                {isRegistering ? (
                <Button 
                    title={loading ? "Rejestracja..." : "Zarejestruj się"} 
                    disabled={loading} 
                    onPress={signUp} 
                    color={COLORS.primary}
                />
                ) : (
                <Button 
                    title={loading ? "Logowanie..." : "Zaloguj się"} 
                    disabled={loading} 
                    onPress={signInWithEmail} 
                    color={COLORS.primary}
                />
                )}
            </View>

            <TouchableOpacity style={styles.toggleButton} onPress={() => setIsRegistering(!isRegistering)}>
                <Text style={styles.toggleText}>
                {isRegistering ? 'Masz już konto? Zaloguj się' : 'Nie masz konta? Zarejestruj się'}
                </Text>
            </TouchableOpacity>
        </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: COLORS.background,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    marginTop: 10,
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.text,
    marginTop: 5,
  },
  input: {
    width: '100%',
    marginVertical: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 10,
    backgroundColor: '#fff',
    fontSize: 16,
    color: COLORS.text,
    // Lekki cień
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 2,
  },
  buttonContainer: {
    width: '100%',
    marginVertical: 20,
    borderRadius: 10,
    overflow: 'hidden', // Aby przycisk respektował border radius
  },
  toggleButton: {
    padding: 10,
  },
  toggleText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});