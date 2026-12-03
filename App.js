import { useState, useEffect } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { supabase } from './lib/supabase';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// ===================================
// 1. IMPORTY EKRANÓW PROJEKTU
// ===================================
import AuthScreen from './screens/AuthScreen';
import HomeScreen from './screens/HomeScreen';
import TaskScreen from './screens/TaskScreen';
import AddExpenseScreen from './screens/AddExpenseScreen';
import AddParticipantScreen from './screens/AddParticipantScreen'; 
import RemoveParticipantScreen from './screens/RemoveParticipantScreen'; // <-- NOWY EKRAN (Moduł 4.7)

const Stack = createNativeStackNavigator();

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  // LOGIKA SESJI
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
  }, []);

  if (loading) {
    return <View style={styles.centerContainer}><Text>Ładowanie aplikacji...</Text></View>;
  }

  // Definicja stosu nawigacyjnego
  return (
    <NavigationContainer>
      <Stack.Navigator>
        {session && session.user ? (
          /* ===================================
             STOS DLA ZALOGOWANEGO UŻYTKOWNIKA
             =================================== */
          <>
            <Stack.Screen name="Home" options={{ title: 'Moje Wydarzenia' }}>
              {props => <HomeScreen {...props} session={session} />}
            </Stack.Screen>
            
            {/* EKRAN GŁÓWNY ZADAŃ/BUDŻETU (Moduł 4.4, 4.5) */}
            <Stack.Screen 
                name="Tasks" 
                component={TaskScreen} 
                options={({ route }) => ({ title: route.params.eventName || 'Zadania' })} 
            />

            {/* EKRAN DODAWANIA WYDATKU (Moduł 4.5) */}
            <Stack.Screen 
                name="AddExpense" 
                component={AddExpenseScreen} 
                options={{ title: 'Nowy Wydatek' }} 
            /> 

            {/* EKRAN DODAWANIA UCZESTNIKA (Moduł 4.6) */}
            <Stack.Screen 
                name="AddParticipant" 
                component={AddParticipantScreen} 
                options={{ title: 'Dodaj Uczestnika' }} 
            />
            
            {/* EKRAN USUWANIA UCZESTNIKA (Moduł 4.7) */}
            <Stack.Screen 
                name="RemoveParticipant" 
                component={RemoveParticipantScreen} // <--- TO JEST KLUCZOWE
                options={{ title: 'Zarządzaj Uczestnikami' }} 
            />
          </>
        ) : (
          /* ===================================
             STOS DLA UŻYTKOWNIKA NIEZALOGOWANEGO
             =================================== */
          <Stack.Screen name="Auth" options={{ headerShown: false }}>
            {props => <AuthScreen {...props} setSession={setSession} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});