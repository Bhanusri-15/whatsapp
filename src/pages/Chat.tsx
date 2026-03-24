import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  Timestamp, 
  addDoc, 
  serverTimestamp,
  updateDoc,
  doc,
  getDocs
} from 'firebase/firestore';
import { 
  MessageCircle, 
  LogOut, 
  Loader2, 
  Search, 
  MoreVertical, 
  Paperclip, 
  Send, 
  Smile, 
  User, 
  Camera, 
  Phone, 
  Video,
  Image as ImageIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { sendMessage, getOrCreateChat } from '@/lib/firestore-utils';
import { StatusFeature } from '@/components/StatusFeature';

interface ChatItem {
  id: string;
  name: string;
  photoURL?: string;
  lastMessage?: string;
  timestamp?: Timestamp;
  otherUserId: string;
}

interface MessageItem {
  id: string;
  senderId: string;
  text: string;
  image?: string;
  timestamp: Timestamp;
}

const Chat = () => {
  const { user, loading, signOut } = useAuth();
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatItem | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Fetch chats
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const chatList: ChatItem[] = [];
      
      for (const chatDoc of snapshot.docs) {
        const data = chatDoc.data();
        const otherUserId = data.participants.find((p: string) => p !== user.uid);
        
        // Fetch other user info
        const userQ = query(collection(db, 'users'), where('uid', '==', otherUserId));
        const userSnap = await getDocs(userQ);
        const otherUserData = userSnap.docs[0]?.data();

        chatList.push({
          id: chatDoc.id,
          name: otherUserData?.name || 'Unknown User',
          photoURL: otherUserData?.photoURL,
          lastMessage: data.lastMessage,
          timestamp: data.timestamp,
          otherUserId,
        });
      }
      
      chatList.sort((a, b) => {
        const timeA = a.timestamp?.toMillis() || 0;
        const timeB = b.timestamp?.toMillis() || 0;
        return timeB - timeA;
      });

      setChats(chatList);
    });

    return () => unsubscribe();
  }, [user]);

  // Fetch messages for selected chat
  useEffect(() => {
    if (!selectedChat || !user) return;

    const q = query(
      collection(db, `chats/${selectedChat.id}/messages`),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messageList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as MessageItem));
      setMessages(messageList);
    });

    return () => unsubscribe();
  }, [selectedChat, user]);

  // Search users
  const searchUsers = async (email: string) => {
    if (!email.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const q = query(collection(db, 'users'), where('email', '==', email));
      const snapshot = await getDocs(q);
      setSearchResults(snapshot.docs.map((doc) => doc.data()));
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const startChat = async (otherUser: any) => {
    if (!user) return;
    
    try {
      const chatId = await getOrCreateChat([user.uid, otherUser.uid]);
      const chatItem: ChatItem = {
        id: chatId,
        name: otherUser.name,
        photoURL: otherUser.photoURL,
        otherUserId: otherUser.uid,
      };
      setSelectedChat(chatItem);
      setSearchQuery('');
      setSearchResults([]);
    } catch (error) {
      console.error('Error starting chat:', error);
      toast.error('Failed to start chat');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedChat || !user) return;

    try {
      await sendMessage(selectedChat.id, user.uid, newMessage);
      
      // Update chat's last message
      const chatRef = doc(db, 'chats', selectedChat.id);
      await updateDoc(chatRef, {
        lastMessage: newMessage,
        timestamp: serverTimestamp(),
      });

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="animate-spin text-green-600" size={32} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" />;
  }

  return (
    <div className="w-full h-full flex bg-gray-50 dark:bg-gray-900">
      {/* Chat List */}
      <div className="w-full md:w-96 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        {/* Search */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="relative mb-4">
            <Search size={18} className="absolute left-3 top-3 text-gray-400" />
            <Input
              placeholder="Search or start new chat..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                searchUsers(e.target.value);
              }}
              className="pl-10"
            />
          </div>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="border-b border-gray-200 dark:border-gray-700">
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 p-3 uppercase">
              New Chat
            </p>
            {searchResults.map((result) => (
              <button
                key={result.uid}
                onClick={() => startChat(result)}
                className="w-full p-3 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 transition-colors"
              >
                <Avatar>
                  <AvatarImage src={result.photoURL} />
                  <AvatarFallback>{result.name?.[0] || '?'}</AvatarFallback>
                </Avatar>
                <div className="text-left flex-1">
                  <p className="font-medium">{result.name}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{result.email}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Chats List */}
        <ScrollArea className="flex-1">
          {chats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
              <MessageCircle size={64} className="text-gray-400" />
              <p className="text-gray-600 dark:text-gray-400 text-center">
                No chats yet. Search for a contact to start chatting!
              </p>
            </div>
          ) : (
            chats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => setSelectedChat(chat)}
                className={`w-full p-4 text-left border-b border-gray-100 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                  selectedChat?.id === chat.id
                    ? 'bg-green-50 dark:bg-gray-700'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={chat.photoURL} />
                    <AvatarFallback>{chat.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{chat.name}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                      {chat.lastMessage || 'No messages yet'}
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </ScrollArea>
      </div>

      {/* Chat View */}
      <div className="hidden md:flex md:flex-1 flex-col bg-white dark:bg-gray-800">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarImage src={selectedChat.photoURL} />
                  <AvatarFallback>{selectedChat.name[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{selectedChat.name}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">Active now</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button size="icon" variant="ghost" className="text-green-600">
                  <Phone size={20} />
                </Button>
                <Button size="icon" variant="ghost" className="text-green-600">
                  <Video size={20} />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.senderId === user.uid ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-xs px-4 py-2 rounded-lg ${
                        msg.senderId === user.uid
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white'
                      }`}
                    >
                      {msg.image && (
                        <img src={msg.image} alt="message" className="rounded mb-2 max-w-xs" />
                      )}
                      {msg.text && <p>{msg.text}</p>}
                      <p
                        className={`text-xs mt-1 ${
                          msg.senderId === user.uid
                            ? 'text-green-100'
                            : 'text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {msg.timestamp?.toDate().toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-end gap-2">
                <Button size="icon" variant="ghost" className="text-green-600">
                  <Smile size={20} />
                </Button>
                <Button size="icon" variant="ghost" className="text-green-600">
                  <Paperclip size={20} />
                </Button>
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Message..."
                  className="flex-1"
                />
                <Button
                  onClick={handleSendMessage}
                  className="bg-green-600 hover:bg-green-700"
                  size="icon"
                >
                  <Send size={20} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <MessageCircle size={64} className="text-gray-400" />
            <p className="text-gray-600 dark:text-gray-400">
              Select a chat to start messaging
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
