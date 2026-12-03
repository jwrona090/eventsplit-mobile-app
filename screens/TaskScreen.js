// ====================================================================
// screens/TaskScreen.js (MODERN UI/UX)
// ====================================================================

import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TextInput, Button, FlatList, Alert, ActivityIndicator, TouchableOpacity, Modal, Pressable, SafeAreaView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const TABS = { TASKS: 'tasks', BUDGET: 'budget' };
const COLORS = {
    primary: '#007AFF',
    secondary: '#28A745',
    background: '#F8F9FA',
    text: '#343A40',
    lightText: '#6C757D',
    card: '#FFFFFF',
    danger: '#DC3545',
    success: '#28A745',
    inputBorder: '#CED4DA',
    shadow: '#000000',
};

export default function TaskScreen() {
    const route = useRoute();
    const navigation = useNavigation();
    const { eventId, eventName, refreshKey } = route.params || {};

    // STANY (LOGIKA ZACHOWANA)
    const [modalVisible, setModalVisible] = useState(false); 
    const [tasks, setTasks] = useState([]);
    const [newTaskName, setNewTaskName] = useState('');
    const [selectedAssignee, setSelectedAssignee] = useState('');
    const [expenses, setExpenses] = useState([]);
    const [totalSpent, setTotalSpent] = useState(0);
    const [balance, setBalance] = useState(0);
    const [participants, setParticipants] = useState([]);
    const [activeTab, setActiveTab] = useState(TABS.TASKS);
    const [loading, setLoading] = useState(false);
    const [loadingBudget, setLoadingBudget] = useState(false);

    if (!eventId) {
        return <View style={styles.centerContainer}><Text>Błąd: Brak ID wydarzenia.</Text></View>;
    }

    // NAPRAWIONA FUNKCJA handleSelect (LOGIKA ZACHOWANA)
    const handleSelect = (id) => {
        setSelectedAssignee(id);
        setModalVisible(false);
    };
    
    // ====================================================================
    // FUNKCJE FETCH (LOGIKA ZACHOWANA)
    // ====================================================================

    const fetchParticipants = useCallback(async () => {
        // ... (Logika fetchParticipants)
        const { data, error } = await supabase
            .from('event_participants')
            .select(`user_id, user_details:users!event_participants_user_id_fkey (username)`)
            .eq('event_id', eventId);
    
        if (error) { console.error("BŁĄD POBIERANIA UCZESTNIKÓW:", error.message); return; }
        
        const formattedParticipants = data.map(p => ({
            id: p.user_id,
            name: p.user_details?.[0]?.username || p.user_details?.username || p.user_id.substring(0, 8), 
        }));
        setParticipants(formattedParticipants);
    }, [eventId]);

    const fetchTasks = useCallback(async () => {
        // ... (Logika fetchTasks)
        setLoading(true);
        const { data, error } = await supabase
            .from('tasks')
            .select(`id, name, is_completed, assignee_id, assigned_user:users (username)`)
            .eq('event_id', eventId);
        if (error) { Alert.alert('Błąd zadań', error.message); } else { setTasks(data); }
        setLoading(false);
    }, [eventId]);

    async function handleCreateTask() {
        // ... (Logika handleCreateTask)
        if (!newTaskName.trim() || !selectedAssignee) { Alert.alert('Błąd', 'Nazwa zadania i przypisany uczestnik są wymagane.'); return; }
        setLoading(true);
        try {
            const { error } = await supabase.from('tasks').insert({ event_id: eventId, name: newTaskName, is_completed: false, assignee_id: selectedAssignee });
            if (error) throw error;
            setNewTaskName('');
            fetchTasks();
        } catch (error) { Alert.alert('Błąd tworzenia', error.message); } finally { setLoading(false); }
    }

    async function handleToggleTask(id, isCompleted) {
        // ... (Logika handleToggleTask)
        setLoading(true);
        try {
            const { error } = await supabase.from('tasks').update({ is_completed: !isCompleted }).eq('id', id);
            if (error) throw error;
            fetchTasks();
        } catch (error) { Alert.alert('Błąd aktualizacji', error.message); } finally { setLoading(false); }
    }
    
    const fetchExpenses = useCallback(async () => {
        // ... (Logika fetchExpenses)
        setLoadingBudget(true);
        const { data: userSession } = await supabase.auth.getSession();
        const currentUserId = userSession.session?.user?.id;
        let totalSum = 0;
        const { data: expenseData, error: expenseError } = await supabase.from('expenses').select(`id, title, amount, payer_id, payer_user:users!expenses_payer_id_fkey (username)`).eq('event_id', eventId);
        if (expenseError) { console.error('Błąd budżetu (Wydatki)', expenseError.message); setLoadingBudget(false); return; }
        const { data: sharesData, error: sharesError } = await supabase.from('expense_shares').select('expense_id, user_id, share_amount'); 
        if (sharesError) { console.error('Błąd budżetu (Udziały)', sharesError.message); setLoadingBudget(false); return; }

        let totalPaid = 0; let totalShare = 0; 
        expenseData.forEach(exp => { totalSum += exp.amount; if (exp.payer_id === currentUserId) { totalPaid += exp.amount; } });
        const validExpenseIds = expenseData.map(exp => exp.id);
        sharesData.forEach(share => { if (validExpenseIds.includes(share.expense_id) && share.user_id === currentUserId) { totalShare += share.share_amount; } });

        const calculatedBalance = totalPaid - totalShare;
        setExpenses(expenseData);
        setTotalSpent(totalSum);
        setBalance(calculatedBalance); 
        setLoadingBudget(false);
    }, [eventId]);

    const navigateToAddExpense = () => {
        navigation.navigate('AddExpense', { eventId, eventName });
    };


    // ====================================================================
    // 5. USEEFFECT I RENDEROWANIE
    // ====================================================================

    // USEEFFECT: Zarządzanie nagłówkiem i odświeżaniem (LOGIKA ZACHOWANA)
    useEffect(() => {
        navigation.setOptions({ 
            title: eventName,
            headerRight: () => (
                <View style={styles.headerButtonsContainer}>
                    <TouchableOpacity 
                        style={[styles.headerButton, {backgroundColor: COLORS.lightText}]} 
                        onPress={() => navigation.navigate('RemoveParticipant', { eventId, eventName })}
                    >
                        <Text style={styles.headerButtonText}>Zarządzaj</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.headerButton} 
                        onPress={() => navigation.navigate('AddParticipant', { eventId, eventName, onGoBack: () => navigation.setParams({ refreshKey: Date.now() }) })}
                    >
                        <Text style={styles.headerButtonText}>Dodaj +</Text>
                    </TouchableOpacity>
                </View>
            )
        });

        // ... (Logika ustawiania Assignee i fetch danych)
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session && !selectedAssignee) { setSelectedAssignee(session.user.id); }
        });
        fetchTasks(); fetchExpenses(); fetchParticipants();
        
        const unsubscribe = navigation.addListener('focus', () => { fetchExpenses(); fetchParticipants(); fetchTasks(); });
        return unsubscribe;

    }, [fetchTasks, fetchExpenses, fetchParticipants, navigation, eventName, eventId, refreshKey]); 


    // Komponent do renderowania pojedynczego zadania (NOWY WYGLĄD KARTY)
    const renderTask = ({ item }) => (
        <TouchableOpacity 
            style={[styles.taskItemCard, item.is_completed && styles.taskItemCompleted]} 
            onPress={() => handleToggleTask(item.id, item.is_completed)} 
        >
            <View style={styles.taskContent}>
                <Text style={[styles.taskText, item.is_completed && styles.taskTextCompleted]}>
                    {item.name}
                </Text>
                <Text style={styles.assigneeText}>
                    Przypisany: {item.assigned_user?.[0]?.username || item.assigned_user?.username || 'Brak danych'} 
                </Text>
            </View>
            
            <MaterialIcons 
                name={item.is_completed ? "check-circle" : "check-circle-outline"} 
                size={28} 
                color={item.is_completed ? COLORS.success : COLORS.inputBorder} 
            />
        </TouchableOpacity>
    );

    // Komponent do renderowania pojedynczego wydatku (ULEPSZONY UI)
    const renderExpense = ({ item }) => (
        <View style={styles.expenseItem}>
            <View style={styles.expenseHeader}>
                <Text style={styles.expenseTitle}>{item.title}</Text>
                <Text style={styles.expenseAmount}>{item.amount.toFixed(2)} PLN</Text>
            </View>
            <Text style={styles.expensePayer}>Zapłacono przez: {item.payer_user?.username || 'Brak danych'}</Text>
        </View>
    );
    
    // Wizualny element wyboru przypisanej osoby (AKTYWNY MODAL)
    const AssigneePicker = () => {
        const currentAssignee = participants.find(p => p.id === selectedAssignee);
        const currentAssigneeName = currentAssignee 
            ? currentAssignee.name 
            : "Wybierz osobę"; 
        
        return (
            <TouchableOpacity 
                style={styles.pickerButton} 
                onPress={() => {
                     if (participants.length === 0) {
                         Alert.alert("Brak uczestników", "Dodaj uczestników do wydarzenia.");
                     } else {
                         setModalVisible(true);
                     }
                }} 
            >
                <Text style={styles.pickerText}>{currentAssigneeName.toUpperCase()}</Text>
                <MaterialIcons name="arrow-drop-down" size={24} color={COLORS.primary} />
            </TouchableOpacity>
        );
    };

    // KOMPONENT MODALA Z LISTĄ UCZESTNIKÓW (NOWY WYGLĄD)
    const ParticipantModal = () => (
        <Modal
            animationType="fade"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
        >
            <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
                <View style={styles.modalView} onStartShouldSetResponder={() => true}> 
                    <Text style={styles.modalTitle}>Przypisz zadanie do:</Text>
                    
                    <FlatList
                        data={participants}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => (
                            <TouchableOpacity 
                                style={[styles.modalOption, item.id === selectedAssignee && styles.modalOptionSelected]} 
                                onPress={() => handleSelect(item.id)}
                            >
                                <Text style={styles.modalOptionText}>
                                    {item.name.toUpperCase()}
                                </Text>
                                {item.id === selectedAssignee && (
                                     <MaterialIcons name="check" size={20} color={COLORS.primary} />
                                )}
                            </TouchableOpacity>
                        )}
                        style={styles.modalList}
                    />

                    <TouchableOpacity style={styles.modalCancelButton} onPress={() => setModalVisible(false)}>
                        <Text style={styles.modalCancelText}>ANULUJ</Text>
                    </TouchableOpacity>
                </View>
            </Pressable>
        </Modal>
    );
    
    return (
        <SafeAreaView style={styles.safeArea}>
            
            <ParticipantModal />
            
            {/* Kontenery Zakładek */}
            <View style={styles.tabContainer}>
                <TouchableOpacity 
                    style={[styles.tabButton, activeTab === TABS.TASKS && styles.activeTab]}
                    onPress={() => setActiveTab(TABS.TASKS)}
                >
                    <Text style={[styles.tabText, activeTab === TABS.TASKS && styles.tabTextActive]}>ZADANIA</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.tabButton, activeTab === TABS.BUDGET && styles.activeTab]}
                    onPress={() => setActiveTab(TABS.BUDGET)}
                >
                    <Text style={[styles.tabText, activeTab === TABS.BUDGET && styles.tabTextActive]}>BUDŻET</Text>
                </TouchableOpacity>
            </View>

            {/* -------------------- WIDOK 1: ZADANIA -------------------- */}
            {activeTab === TABS.TASKS && (
                <View style={styles.content}>
                    <View style={styles.createSection}>
                        <AssigneePicker /> 
                        <TextInput 
                            style={[styles.input, styles.taskInput]} 
                            onChangeText={setNewTaskName} 
                            value={newTaskName} 
                            placeholder="Nowe zadanie..." 
                            placeholderTextColor={COLORS.lightText}
                        />
                        <TouchableOpacity 
                            style={styles.createButton} 
                            onPress={handleCreateTask} 
                            disabled={loading || !newTaskName.trim()}
                        >
                            <Text style={styles.createButtonText}>DODAJ</Text>
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator style={styles.loading} size="large" color={COLORS.primary} />
                    ) : (
                        <FlatList
                            data={tasks}
                            keyExtractor={(item) => item.id}
                            renderItem={renderTask}
                            style={styles.list}
                            contentContainerStyle={{paddingBottom: 20}}
                            ListEmptyComponent={<Text style={styles.emptyText}>Brak zadań w tym wydarzeniu.</Text>}
                        />
                    )}
                </View>
            )}

            {/* -------------------- WIDOK 2: BUDŻET -------------------- */}
            {activeTab === TABS.BUDGET && (
                <View style={styles.content}>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryText}>Łączne wydatki w wydarzeniu: {totalSpent.toFixed(2)} PLN</Text>
                        
                        <Text style={[
                            styles.summaryTextBalance, 
                            { color: balance >= 0 ? COLORS.success : COLORS.danger }
                        ]}>
                            {balance >= 0 ? 'DO ZWROTU: ' : 'TWÓJ DŁUG: '} 
                            {Math.abs(balance).toFixed(2)} PLN
                        </Text>
                        
                         <TouchableOpacity style={styles.expenseButton} onPress={navigateToAddExpense}>
                            <Text style={styles.expenseButtonText}>DODAJ NOWY WYDATEK</Text>
                        </TouchableOpacity>
                    </View>

                    {loadingBudget ? (
                        <ActivityIndicator style={styles.loading} size="large" color={COLORS.primary} />
                    ) : (
                        <FlatList
                            data={expenses}
                            keyExtractor={(item) => item.id}
                            renderItem={renderExpense}
                            style={styles.list}
                            contentContainerStyle={{paddingBottom: 20}}
                            ListEmptyComponent={<Text style={styles.emptyText}>Brak wydatków w tym wydarzeniu.</Text>}
                        />
                    )}
                </View>
            )}

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 10 },
    content: { flex: 1, paddingHorizontal: 10 },
    
    // NAGŁÓWEK
    headerButtonsContainer: {
        flexDirection: 'row',
        marginRight: -10,
    },
    headerButton: {
        marginLeft: 8,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: COLORS.primary,
    },
    headerButtonText: {
        color: COLORS.card,
        fontWeight: '600',
        fontSize: 14,
    },

    // ZAKŁADKI
    tabContainer: { 
        flexDirection: 'row', 
        marginBottom: 15, 
        backgroundColor: COLORS.card,
        borderRadius: 10,
        overflow: 'hidden',
        marginTop: 10,
    },
    tabButton: { 
        flex: 1, 
        paddingVertical: 12, 
        alignItems: 'center', 
        borderBottomWidth: 3, 
        borderColor: 'transparent',
    },
    activeTab: { 
        borderColor: COLORS.primary 
    },
    tabText: { 
        fontSize: 14, 
        color: COLORS.lightText, 
        fontWeight: '600' 
    },
    tabTextActive: { 
        color: COLORS.text, 
        fontWeight: 'bold' 
    }, 

    // SEKCJA TWORZENIA ZADAŃ
    createSection: { 
        flexDirection: 'row', 
        marginBottom: 20, 
        alignItems: 'center',
        paddingVertical: 5,
    },
    input: { 
        height: 48,
        flex: 1, 
        borderWidth: 1, 
        borderColor: COLORS.inputBorder, 
        padding: 10, 
        borderRadius: 8, 
        marginRight: 10,
        backgroundColor: COLORS.card,
        color: COLORS.text,
    },
    taskInput: { flex: 1 },
    createButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 8,
        paddingHorizontal: 15,
        height: 48,
        justifyContent: 'center',
    },
    createButtonText: {
        color: COLORS.card,
        fontWeight: 'bold',
        fontSize: 14,
    },
    
    // PICKER (MODAL TRIGGER)
    pickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: COLORS.primary,
        padding: 10,
        borderRadius: 8,
        marginRight: 10,
        width: '35%',
        height: 48,
        backgroundColor: COLORS.card,
    },
    pickerText: {
        color: COLORS.primary,
        fontWeight: 'bold',
        fontSize: 14,
    },
    
    // LISTA ZADAŃ (KARTY)
    taskItemCard: {
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        backgroundColor: COLORS.card,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    taskItemCompleted: {
        opacity: 0.7,
        backgroundColor: '#E9ECEF',
    },
    taskContent: {
        flex: 1,
        marginRight: 10,
    },
    taskText: { 
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.text,
    },
    taskTextCompleted: { 
        textDecorationLine: 'line-through', 
        color: COLORS.lightText 
    },
    assigneeText: { 
        fontSize: 12, 
        color: COLORS.lightText, 
        marginTop: 3 
    },

    // SEKCJA BUDŻETU
    summaryBox: {
        padding: 20,
        backgroundColor: COLORS.card,
        borderRadius: 12,
        marginBottom: 20,
        alignItems: 'center',
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 4,
    },
    summaryText: { 
        fontSize: 16, 
        marginBottom: 5, 
        fontWeight: '500',
        color: COLORS.text,
    },
    summaryTextBalance: { 
        fontSize: 20, 
        marginBottom: 15, 
        fontWeight: '800' 
    },
    expenseButton: {
        backgroundColor: COLORS.secondary,
        borderRadius: 8,
        paddingVertical: 10,
        paddingHorizontal: 20,
        marginTop: 10,
    },
    expenseButtonText: {
        color: COLORS.card,
        fontWeight: 'bold',
        fontSize: 14,
    },
    expenseItem: {
        padding: 15,
        borderRadius: 10,
        marginBottom: 10,
        backgroundColor: COLORS.card,
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    expenseHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 5,
    },
    expenseTitle: { 
        fontSize: 16, 
        fontWeight: 'bold',
        color: COLORS.text,
    },
    expenseAmount: { 
        fontSize: 16, 
        color: COLORS.text,
        fontWeight: 'bold'
    },
    expensePayer: { 
        fontSize: 12, 
        color: COLORS.lightText 
    },

    // MODAL
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
    },
    modalView: {
        width: '85%',
        backgroundColor: COLORS.card,
        borderRadius: 15,
        padding: 25,
        alignItems: 'stretch',
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 8,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '800',
        marginBottom: 15,
        textAlign: 'center',
        color: COLORS.text,
    },
    modalList: {
        maxHeight: 250, 
        marginBottom: 15,
    },
    modalOption: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.inputBorder,
    },
    modalOptionSelected: {
        backgroundColor: '#F0F8FF', // Bardzo delikatne tło dla zaznaczonego
        borderRadius: 5,
        paddingHorizontal: 5,
    },
    modalOptionText: {
        fontSize: 16,
        fontWeight: '500',
        color: COLORS.text,
    },
    modalCancelButton: {
        backgroundColor: COLORS.danger,
        borderRadius: 8,
        paddingVertical: 12,
        marginTop: 10,
        alignItems: 'center',
    },
    modalCancelText: {
        color: COLORS.card,
        fontWeight: 'bold',
        fontSize: 16,
    },
    
    // UTILITY
    list: { width: '100%' },
    loading: { marginVertical: 20 },
    emptyText: { textAlign: 'center', color: COLORS.lightText, marginTop: 30 },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});