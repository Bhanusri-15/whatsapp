import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  serverTimestamp, 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  Timestamp,
  FieldValue
} from 'firebase/firestore';
import { db } from './firebase';

export interface UserDocument {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  lastSeen: Timestamp | FieldValue;
}

export interface Message {
  id?: string;
  chatId: string;
  senderId: string;
  text: string;
  image?: string | null;
  timestamp: Timestamp | FieldValue;
}

export interface Chat {
  id?: string;
  participants: string[];
  lastMessage?: string;
  timestamp: Timestamp | FieldValue;
}

export interface Status {
  id?: string;
  userId: string;
  image: string;
  text?: string;
  timestamp: Timestamp | FieldValue;
}

/**
 * Create or update a user document in Firestore
 */
export async function createUserDocument(
  uid: string,
  name: string,
  email: string,
  photoURL: string | null = null
): Promise<void> {
  try {
    const userRef = doc(db, 'users', uid);
    const userData: UserDocument = {
      uid,
      name,
      email,
      photoURL,
      lastSeen: serverTimestamp(),
    };

    await setDoc(userRef, userData, { merge: true });
  } catch (error) {
    console.error('Error creating user document:', error);
    throw error;
  }
}

/**
 * Update user last seen
 */
export async function updateLastSeen(uid: string): Promise<void> {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, { lastSeen: serverTimestamp() });
}

/**
 * Get or create a chat between users
 */
export async function getOrCreateChat(participants: string[]): Promise<string> {
  const chatsRef = collection(db, 'chats');
  const q = query(chatsRef, where('participants', 'array-contains', participants[0]));
  
  // Note: Simplified logic, usually you check all participants
  // For now, let's create a new chat or find existing one
  const existingChats = await getDoc(doc(db, 'chats', participants.sort().join('_')));
  if (existingChats.exists()) {
    return existingChats.id;
  }
  
  const chatId = participants.sort().join('_');
  await setDoc(doc(db, 'chats', chatId), {
    participants,
    timestamp: serverTimestamp(),
    lastMessage: ''
  });
  return chatId;
}

/**
 * Send a message
 */
export async function sendMessage(chatId: string, senderId: string, text: string, image: string | null = null): Promise<void> {
  const messagesRef = collection(db, 'messages');
  const timestamp = serverTimestamp();
  
  await addDoc(messagesRef, {
    chatId,
    senderId,
    text,
    image,
    timestamp
  });
  
  const chatRef = doc(db, 'chats', chatId);
  await updateDoc(chatRef, {
    lastMessage: text || 'Image',
    timestamp
  });
}

/**
 * Get user document from Firestore
 */
export async function getUserDocument(uid: string): Promise<UserDocument | null> {
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return userSnap.data() as UserDocument;
    } else {
      return null;
    }
  } catch (error) {
    console.error('Error fetching user document:', error);
    throw error;
  }
}

/**
 * Update user document in Firestore
 */
export async function updateUserDocument(
  uid: string,
  data: Partial<Omit<UserDocument, 'uid' | 'lastSeen'>>
): Promise<void> {
  try {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, data);
  } catch (error) {
    console.error('Error updating user document:', error);
    throw error;
  }
}
