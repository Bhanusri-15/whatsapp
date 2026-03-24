import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  Timestamp,
  getDocs,
  addDoc,
  serverTimestamp,
  updateDoc,
  doc,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  Phone,
  Video,
  Search,
  MoreVertical,
  ArrowLeft,
  Send,
  Plus,
  Smile,
  Paperclip,
  Mic,
  Loader2,
  X,
  Edit3,
} from 'lucide-react';
import EmojiPicker, { EmojiClickData } from 'emoji-picker-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface Message {
  id: string;
  senderId: string;
  text: string;
  image?: string;
  createdAt: Timestamp;
  read: boolean;
}

interface ChatInfo {
  id: string;
  name: string;
  avatar?: string;
  status?: string;
  participants: string[];
}

export default function ChatScreen() {
  const { chatId } = useParams<{ chatId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInfo, setChatInfo] = useState<ChatInfo | null>(null);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [newChatName, setNewChatName] = useState('');
  const [renamingChat, setRenamingChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const renameChat = async () => {
    if (!newChatName.trim() || !chatId) return;
    
    try {
      setRenamingChat(true);
      const chatDocRef = doc(db, 'chats', chatId);
      await updateDoc(chatDocRef, {
        customName: newChatName.trim(),
      });
      setChatInfo((prev) => prev ? { ...prev, name: newChatName } : null);
      toast.success('Chat renamed successfully');
      setShowRenameDialog(false);
      setNewChatName('');
    } catch (error) {
      console.error('Error renaming chat:', error);
      toast.error('Failed to rename chat');
    } finally {
      setRenamingChat(false);
    }
  };

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch chat info and messages
  useEffect(() => {
    if (!chatId || !user) return;

    // Fetch chat document to get participant info
    const chatQuery = query(collection(db, 'chats'), where('__name__', '==', chatId));

    const unsubscribe = onSnapshot(
      chatQuery,
      async (snapshot) => {
        if (snapshot.docs[0]) {
          const chatData = snapshot.docs[0].data();
          const otherUserId = chatData.participants.find((p: string) => p !== user.uid);

          if (otherUserId) {
            const userQuery = query(collection(db, 'users'), where('uid', '==', otherUserId));
            const userSnap = await getDocs(userQuery);
            const otherUserData = userSnap.docs[0]?.data();

            // Use custom name if set, otherwise use user's display name
            const displayName = chatData.customName || otherUserData?.displayName || otherUserData?.email || 'User';

            setChatInfo({
              id: chatId,
              name: displayName,
              avatar: otherUserData?.photoURL,
              participants: chatData.participants,
            });
          }
        }
      },
      (error) => {
        console.error('Error fetching chat:', error);
        toast.error('Failed to load chat');
      }
    );

    return () => unsubscribe();
  }, [chatId, user]);

  // Fetch messages
  useEffect(() => {
    if (!chatId) return;

    const messagesRef = collection(db, `chats/${chatId}/messages`);
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const messageList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        } as Message));
        setMessages(messageList);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching messages:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [chatId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!messageText.trim() && !selectedImage) || !chatId || !user) return;

    setSending(true);
    try {
      let imageUrl: string | undefined;
      
      // Convert image to base64 if selected
      if (selectedImage) {
        const reader = new FileReader();
        imageUrl = await new Promise((resolve) => {
          reader.onload = (event) => {
            resolve(event.target?.result as string);
          };
          reader.readAsDataURL(selectedImage);
        });
      }

      const messagesRef = collection(db, `chats/${chatId}/messages`);
      await addDoc(messagesRef, {
        senderId: user.uid,
        text: messageText.trim(),
        image: imageUrl, // Store base64 image
        createdAt: serverTimestamp(),
        read: false,
      });

      // Update chat's last message
      const chatRef = doc(db, 'chats', chatId);
      await updateDoc(chatRef, {
        lastMessage: selectedImage ? '📷 Photo' : messageText.trim(),
        lastMessageTime: serverTimestamp(),
      });

      setMessageText('');
      clearImageSelection();
      inputRef.current?.focus();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    try {
      await deleteDoc(doc(db, `chats/${chatId}/messages`, messageId));
      toast.success('Message deleted');
    } catch (error) {
      console.error('Error deleting message:', error);
      toast.error('Failed to delete message');
    }
  };

  const formatTime = (timestamp: Timestamp | null) => {
    if (!timestamp) {
      return 'sending...';
    }
    return new Date(timestamp.toMillis()).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    setMessageText((prev) => prev + emojiData.emoji);
    inputRef.current?.focus();
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImageSelection = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="animate-spin text-green-600" size={40} />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Chat Header */}
      <div className="h-16 border-b border-gray-200 dark:border-gray-700 px-4 flex items-center justify-between bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-3 flex-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/')}
            className="md:hidden"
          >
            <ArrowLeft size={20} />
          </Button>
          <Avatar>
            <AvatarImage src={chatInfo?.avatar} />
            <AvatarFallback>{chatInfo?.name[0]}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">{chatInfo?.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Active now</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost">
            <Search size={20} className="text-gray-600 dark:text-gray-400" />
          </Button>

          {/* Chat Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost">
                <MoreVertical size={20} className="text-gray-600 dark:text-gray-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem>👤 Contact info</DropdownMenuItem>
              <DropdownMenuItem>✓ Select messages</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>🔕 Mute notifications</DropdownMenuItem>
              <DropdownMenuItem>⏰ Disappearing messages</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => toast.info('Added to favorites')}>
                ⭐ Add to favorites
              </DropdownMenuItem>
              <DropdownMenuItem>📋 Add to list</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => {
                setNewChatName(chatInfo?.name || '');
                setShowRenameDialog(true);
              }}>
                ✏️ Rename chat
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/settings')}>
                ⚙️ Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/')}>👁️ Close chat</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600">🚩 Report</DropdownMenuItem>
              <DropdownMenuItem className="text-red-600">🚫 Block</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600">🗑️ Clear chat</DropdownMenuItem>
              <DropdownMenuItem className="text-red-600">Delete chat</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4 max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 dark:text-gray-400 py-8">
              No messages yet. Start the conversation!
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.senderId === user?.uid ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                    message.senderId === user?.uid
                      ? 'bg-green-500 text-white rounded-br-none'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-none'
                  } group relative`}
                >
                  {message.image && (
                    <img
                      src={message.image}
                      alt="message"
                      className="rounded mb-2 max-w-xs"
                    />
                  )}
                  <p className="break-words">{message.text}</p>
                  <p
                    className={`text-xs mt-1 ${
                      message.senderId === user?.uid
                        ? 'text-green-100'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {formatTime(message.createdAt)}
                    {message.senderId === user?.uid && ' ✓✓'}
                  </p>

                  {/* Delete Message on Hover (if sender) */}
                  {message.senderId === user?.uid && (
                    <button
                      onClick={() => deleteMessage(message.id)}
                      className="absolute top-1 right-1 text-white opacity-0 group-hover:opacity-100 transition-opacity text-xs bg-red-500 hover:bg-red-600 px-2 py-1 rounded"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Message Input Area */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800">
        {/* Image Preview */}
        {imagePreview && (
          <div className="mb-4 relative inline-block">
            <img
              src={imagePreview}
              alt="preview"
              className="rounded max-h-32 max-w-xs"
            />
            <button
              onClick={clearImageSelection}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <form onSubmit={sendMessage} className="flex gap-2 items-end relative">
          {/* File Input (hidden) */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
          />

          {/* Plus Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost">
                <Plus size={20} className="text-gray-600 dark:text-gray-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                🖼️ Gallery
              </DropdownMenuItem>
              <DropdownMenuItem>👤 Contact</DropdownMenuItem>
              <DropdownMenuItem>🎵 Audio</DropdownMenuItem>
              <DropdownMenuItem>📊 Poll</DropdownMenuItem>
              <DropdownMenuItem>💳 Payment</DropdownMenuItem>
              <DropdownMenuItem>📅 Event</DropdownMenuItem>
              <DropdownMenuItem>🤖 AI Image</DropdownMenuItem>
              <DropdownMenuItem>📄 Document</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Emoji Picker Button */}
          <div className="relative">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            >
              <Smile size={20} className="text-gray-600 dark:text-gray-400" />
            </Button>

            {/* Emoji Picker Popup */}
            {showEmojiPicker && (
              <div className="absolute bottom-16 left-0 z-50">
                <EmojiPicker onEmojiClick={handleEmojiClick} />
              </div>
            )}
          </div>

          {/* Input Field */}
          <div className="flex-1">
            <Input
              ref={inputRef}
              type="text"
              placeholder="Aa"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(e as any);
                }
              }}
              autoFocus
              className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
            />
          </div>

          {/* Microphone / Send Button */}
          {messageText.trim() || selectedImage ? (
            <Button
              type="submit"
              disabled={sending}
              size="icon"
              className="bg-green-600 hover:bg-green-700"
            >
              {sending ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Send size={20} />
              )}
            </Button>
          ) : (
            <Button size="icon" variant="ghost">
              <Mic size={20} className="text-gray-600 dark:text-gray-400" />
            </Button>
          )}
        </form>
      </div>

      {/* Rename Chat Dialog */}
      <Dialog open={showRenameDialog} onOpenChange={setShowRenameDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Chat</DialogTitle>
            <DialogDescription>Give this chat a custom name</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              value={newChatName}
              onChange={(e) => setNewChatName(e.target.value)}
              placeholder="Enter new chat name"
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowRenameDialog(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={renameChat}
                disabled={renamingChat}
                className="bg-green-600 hover:bg-green-700"
              >
                {renamingChat ? <Loader2 className="animate-spin mr-2" size={18} /> : null}
                Rename
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
