import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  Timestamp,
  getDocs,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Loader2, MessageCircle, Star } from 'lucide-react';
import { toast } from 'sonner';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';

interface Chat {
  id: string;
  name: string;
  avatar?: string;
  lastMessage?: string;
  lastMessageTime?: Timestamp;
  participants: string[];
  unreadCount: number;
  isGroup?: boolean;
  isFavorite?: boolean;
  isArchived?: boolean;
}

interface ChatListProps {
  onNewChat?: () => void;
}

export default function ChatList({ onNewChat }: ChatListProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chats, setChats] = useState<Chat[]>([]);
  const [filteredChats, setFilteredChats] = useState<Chat[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'unread' | 'favorite' | 'groups' | 'archived'>('all');

  useEffect(() => {
    if (!user) return;

    // Fetch chats where user is a participant
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const chatList: Chat[] = [];

        for (const chatDoc of snapshot.docs) {
          const data = chatDoc.data();
          const isGroup = data.isGroup || data.participants.length > 2;
          const otherUserId = isGroup ? null : data.participants.find((p: string) => p !== user.uid);

          // Fetch other user info if not a group
          let chatName = data.groupName || 'Unknown';
          let chatAvatar = data.groupAvatar;

          // Check for custom name first
          if (data.customName) {
            chatName = data.customName;
          } else if (otherUserId) {
            const userQuery = query(collection(db, 'users'), where('uid', '==', otherUserId));
            const userSnap = await getDocs(userQuery);
            const otherUserData = userSnap.docs[0]?.data();
            chatName = otherUserData?.displayName || otherUserData?.email || 'Unknown';
            chatAvatar = otherUserData?.photoURL;
          }

          chatList.push({
            id: chatDoc.id,
            name: chatName,
            avatar: chatAvatar,
            lastMessage: data.lastMessage,
            lastMessageTime: data.lastMessageTime,
            participants: data.participants,
            unreadCount: data.unreadCount || 0,
            isGroup,
            isFavorite: data.isFavorite || false,
            isArchived: data.isArchived || false,
          });
        }

        // Sort by last message time
        chatList.sort((a, b) => {
          const timeA = a.lastMessageTime?.toMillis() || 0;
          const timeB = b.lastMessageTime?.toMillis() || 0;
          return timeB - timeA;
        });

        setChats(chatList);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching chats:', error);
        toast.error('Failed to load chats');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Handle search and filtering
  useEffect(() => {
    let filtered = chats;

    // Apply tab filters
    switch (activeTab) {
      case 'unread':
        filtered = filtered.filter((chat) => chat.unreadCount > 0);
        break;
      case 'favorite':
        filtered = filtered.filter((chat) => chat.isFavorite);
        break;
      case 'groups':
        filtered = filtered.filter((chat) => chat.isGroup);
        break;
      case 'archived':
        filtered = filtered.filter((chat) => chat.isArchived);
        break;
      case 'all':
      default:
        filtered = filtered.filter((chat) => !chat.isArchived);
        break;
    }

    // Apply search
    if (searchQuery) {
      filtered = filtered.filter((chat) =>
        chat.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredChats(filtered);
  }, [chats, searchQuery, activeTab]);

  const formatTime = (timestamp?: Timestamp) => {
    if (!timestamp) return '';

    const date = new Date(timestamp.toMillis());
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / (3600000 * 24));

    if (diffMins < 1) return 'Now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;

    return date.toLocaleDateString();
  };

  return (
    <div className="h-full flex flex-col md:flex-row bg-white dark:bg-gray-900">
      {/* Chat List Sidebar */}
      <div className="w-full md:w-96 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        {/* Filter Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
          <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)} className="w-full">
            <TabsList className="w-full justify-start rounded-none bg-transparent border-b-0 p-0 h-auto">
              <TabsTrigger value="all" className="rounded-none border-b-2 border-transparent data-[state=active]:border-b-2 data-[state=active]:border-green-600">
                All
              </TabsTrigger>
              <TabsTrigger value="unread" className="rounded-none border-b-2 border-transparent data-[state=active]:border-b-2 data-[state=active]:border-green-600">
                Unread
              </TabsTrigger>
              <TabsTrigger value="favorite" className="rounded-none border-b-2 border-transparent data-[state=active]:border-b-2 data-[state=active]:border-green-600">
                <Star size={16} className="mr-1" />
                Favorites
              </TabsTrigger>
              <TabsTrigger value="groups" className="rounded-none border-b-2 border-transparent data-[state=active]:border-b-2 data-[state=active]:border-green-600">
                Groups
              </TabsTrigger>
              <TabsTrigger value="archived" className="rounded-none border-b-2 border-transparent data-[state=active]:border-b-2 data-[state=active]:border-green-600">
                Archived
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Search Bar */}
        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <div className="relative">
            <Input
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-gray-100 dark:bg-gray-800 border-0"
            />
          </div>
        </div>

        {/* Chats List */}
        <ScrollArea className="flex-1">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="animate-spin text-green-600" size={28} />
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
              <MessageCircle size={64} className="text-gray-300 dark:text-gray-700" />
              <p className="text-gray-600 dark:text-gray-400">
                {searchQuery ? 'No chats found' : `No ${activeTab} chats yet`}
              </p>
              {activeTab === 'all' && (
                <Button
                  onClick={() => onNewChat?.()}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Plus size={16} className="mr-2" />
                  New Chat
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {filteredChats.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => navigate(`/chat/${chat.id}`)}
                  className="w-full p-3 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left flex gap-3"
                >
                  <Avatar className="h-12 w-12 flex-shrink-0">
                    <AvatarImage src={chat.avatar} />
                    <AvatarFallback>{chat.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline gap-2">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900 dark:text-white truncate">
                          {chat.name}
                        </p>
                        {chat.isGroup && (
                          <span className="text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-100 rounded-full">
                            Group
                          </span>
                        )}
                        {chat.isFavorite && <Star size={14} className="text-yellow-500 flex-shrink-0" />}
                      </div>
                      <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                        {formatTime(chat.lastMessageTime)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                      {chat.lastMessage || 'No messages yet'}
                    </p>
                    {chat.unreadCount > 0 && (
                      <div className="mt-1 inline-block px-2 py-0.5 bg-green-600 text-white text-xs rounded-full">
                        {chat.unreadCount} unread
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Right side: Placeholder or chat content */}
      <div className="hidden md:flex flex-1 items-center justify-center bg-gray-50 dark:bg-gray-800">
        <div className="text-center">
          <MessageCircle size={80} className="mx-auto mb-4 text-gray-300 dark:text-gray-700" />
          <p className="text-gray-500 dark:text-gray-400 mb-4">Select a chat to start messaging</p>
          <Button
            onClick={() => onNewChat?.()}
            className="bg-green-600 hover:bg-green-700"
          >
            <Plus size={16} className="mr-2" />
            New Chat
          </Button>
        </div>
      </div>

      {/* Floating Action Button */}
      <Button
        onClick={() => onNewChat?.()}
        className="fixed bottom-24 md:bottom-8 right-8 rounded-full w-14 h-14 bg-green-600 hover:bg-green-700 shadow-lg flex items-center justify-center"
      >
        <Plus size={24} />
      </Button>
    </div>
  );
}
