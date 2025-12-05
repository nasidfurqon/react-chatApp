import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  addDoc,
  messagesCollection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  uploadImageFile,
} from "../services/firebase";

import * as ImagePicker from "expo-image-picker";
import {
  getPendingMessages,
  getUserEmail,
  removePendingMessage,
  savePendingMessage,
} from "../services/mmkv";

type MessageType = {
  id: string;
  localId?: string;
  text?: string;
  user: string;
  to?: string;
  imageUrl?: string;
  createdAt: { seconds: number; nanoseconds: number } | null;
  status?: "sending" | "sent";
};

type Mahasiswa = { id: string; nama?: string; email?: string; noHp?: string };
const parseRecipientData = (recipientParam: any): Mahasiswa | null => {
  try {
    if (recipientParam) {
      const parsed =
        typeof recipientParam === "string"
          ? JSON.parse(recipientParam)
          : recipientParam;
      if (parsed && parsed.email) {
        console.log("Parsed recipient:", parsed);
        return parsed;
      }
    }
  } catch (e) {
    console.warn("failed to parse recipient param", e);
  }
  return null;
};

export default function ChatScreen() {
  const searchParams = useLocalSearchParams();
  const userEmail = getUserEmail();
  const name = searchParams?.name ?? userEmail ?? "Guest";

  const [message, setMessage] = useState<string>("");
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [recipient, setRecipient] = useState<Mahasiswa | null>(() =>
    parseRecipientData(searchParams?.recipient)
  );
  const retryRef = useRef<number | null>(null);

  useEffect(() => {
    const newRecipient = parseRecipientData(searchParams?.recipient);
    setRecipient(newRecipient);
  }, [searchParams?.recipient]);

  useEffect(() => {
    if (!recipient) {
      setMessages([]);
      return;
    }

    const userEmail = getUserEmail();
    const q = query(messagesCollection, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(q, (snapshot) => {
      const list: MessageType[] = [];
      snapshot.forEach((doc) => {
        list.push({
          id: doc.id,
          ...(doc.data() as Omit<MessageType, "id">),
        });
      });
      const filtered = list.filter((m) => {
        return (
          (m.user === userEmail && m.to === recipient.email) ||
          (m.user === recipient.email && m.to === userEmail)
        );
      });
      setMessages(filtered as MessageType[]);
    });
    return () => unsub();
  }, [recipient]);

  useEffect(() => {
    const tryPushPending = async () => {
      const pendings = getPendingMessages();
      if (!pendings || pendings.length === 0) return;
      for (const p of pendings) {
        try {
          let imageUrl = p.imageUrl;
          if (p.imageUri && !p.imageUrl) {
            // upload and get url
            imageUrl = await uploadImageFile(
              p.imageUri,
              `messages/${Date.now()}_${Math.random()}`
            );
          }
          await addDoc(messagesCollection, {
            text: p.text ?? null,
            user: p.user,
            to: p.to ?? null,
            imageUrl: imageUrl ?? null,
            createdAt: serverTimestamp(),
          });
          removePendingMessage(p.localId);
        } catch (err) {
          console.warn("push pending failed", err);
        }
      }
    };

    tryPushPending();
    retryRef.current = setInterval(tryPushPending, 10000) as any;
    return () => {
      if (retryRef.current) clearInterval(retryRef.current as any);
    };
  }, []);

  const sendMessage = async (imageUri?: string) => {
    if (!message.trim() && !imageUri) return;
    const localId = `${Date.now()}_${Math.random()}`;
    const userEmail = getUserEmail();
    const newMsg: MessageType = {
      id: localId,
      localId,
      text: message || undefined,
      user: userEmail || name,
      to: recipient?.email,
      imageUrl: imageUri ? imageUri : undefined,
      createdAt: null,
      status: "sending",
    };
    setMessages((s) => [...s, newMsg]);
    setMessage("");

    try {
      let uploadedUrl = undefined;
      if (imageUri && imageUri.startsWith("file")) {
        uploadedUrl = await uploadImageFile(
          imageUri,
          `messages/${Date.now()}_${Math.random()}`
        );
      }

      await addDoc(messagesCollection, {
        text: newMsg.text ?? null,
        user: newMsg.user,
        to: newMsg.to ?? null,
        imageUrl: uploadedUrl ?? newMsg.imageUrl ?? null,
        createdAt: serverTimestamp(),
      });
      removePendingMessage(localId);
    } catch (err) {
      console.warn(err);
      // store pending message
      savePendingMessage({ ...newMsg, imageUri: imageUri ?? null });
      Alert.alert("Anda Offline", "Pesan disimpan dan akan dikirim saat online");
    }
  };

  const pickImageAndSend = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.5, 
        allowsEditing: false,
        legacy: true, 
      });
     
      if (
        !res.canceled &&
        (res as any).assets &&
        (res as any).assets.length > 0
      ) {
        const uri = (res as any).assets[0].uri;
        if (uri) await sendMessage(uri);
      }
    } catch (err) {
      console.warn("Image picker error", err);
      Alert.alert(
        "Gagal",
        "Tidak dapat membuka galeri. Pastikan izin diberikan."
      );
    }
  };

  const renderItem = ({ item }: { item: MessageType }) => (
    <View
      style={[
        styles.msgBox,
        item.user === name ? styles.myMsg : styles.otherMsg,
      ]}
    >
      <Text style={styles.sender}>{item.user}</Text>
      {item.imageUrl ? (
        <Image
          source={{ uri: item.imageUrl }}
          style={{ width: 160, height: 100, borderRadius: 6 }}
        />
      ) : null}
      {item.text ? <Text>{item.text}</Text> : null}
      {item.status === "sending" && (
        <ActivityIndicator
          size="small"
          color="#007AFF"
          style={{ position: "absolute", right: 6, bottom: 6 }}
        />
      )}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      {/* header with back button and recipient name */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>{"<"}</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>
            {recipient ? `${recipient.nama ?? recipient.email}` : "Chat"}
          </Text>
        </View>
      </View>

      {!recipient ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            Silakan pilih user dari daftar untuk memulai chat
          </Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 60}
          style={{ flex: 1 }}
        >
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ padding: 10, paddingBottom: 120 }}
            keyboardShouldPersistTaps="handled"
          />

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder={`Kirim ke ${recipient.nama ?? recipient.email}`}
              value={message}
              onChangeText={setMessage}
            />
            <TouchableOpacity
              style={styles.imageButton}
              onPress={pickImageAndSend}
            >
              <Text style={styles.buttonText}>Image</Text>
            </TouchableOpacity>
            <View style={{ width: 8 }} />
            <TouchableOpacity
              style={styles.sendButton}
              onPress={() => sendMessage()}
            >
              <Text style={styles.buttonText}>Kirim</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  msgBox: {
    padding: 10,
    marginVertical: 6,
    borderRadius: 6,
    maxWidth: "80%",
  },
  myMsg: {
    backgroundColor: "#d1f0ff",
    alignSelf: "flex-end",
  },
  otherMsg: {
    backgroundColor: "#eee",
    alignSelf: "flex-start",
  },
  sender: {
    fontWeight: "bold",
    marginBottom: 2,
    fontSize: 12,
  },
  inputRow: {
    flexDirection: "row",
    padding: 10,
    borderTopWidth: 1,
    borderColor: "#ccc",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    marginRight: 10,
    padding: 8,
    borderRadius: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  backButton: { paddingRight: 12 },
  backText: { color: "#007AFF", fontWeight: "600", fontSize: 18 },
  headerTitleWrap: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  imageButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  sendButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    textAlign: "center",
  },
});
