import { router } from "expo-router";
import { signOut } from "firebase/auth";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, fetchAllUsers } from "../services/firebase";
import { getUserEmail } from "../services/mmkv";

type User = { id: string; uid?: string; email?: string };

export default function UsersScreen() {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchAllUsers();
        const currentUserEmail = getUserEmail();
        const filtered = list.filter((u: any) => u.email !== currentUserEmail);
        setUsers(
          filtered.map((u: any) => ({ id: u.id, uid: u.uid, email: u.email }))
        );
      } catch (err) {
        console.warn("fetchAllUsers failed", err);
      }
    })();
  }, []);

  const openChat = (u: User) => {
    router.push({
      pathname: "/screens/ChatScreen",
      params: { recipient: JSON.stringify(u) },
    });
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Apakah Anda yakin ingin keluar?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut(auth);
            const { clearLogin } = await import("../services/mmkv");
            clearLogin();
            router.replace("/auth/login");
          } catch (err) {
            console.warn("Logout error", err);
            Alert.alert("Error", "Gagal logout");
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Aplikasi Chat Sederhana</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={users}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} onPress={() => openChat(item)}>
            <Text style={styles.name}>{item.email ?? item.id}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: "700" },
  logoutButton: {
    backgroundColor: "#FF3B30",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  logoutText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  item: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 8,
  },
  name: { fontWeight: "700" },
  email: { color: "#666", marginTop: 4 },
});
