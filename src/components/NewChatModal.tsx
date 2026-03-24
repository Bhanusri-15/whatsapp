import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
  updateDoc,
  doc,
  getDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Search, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

interface ContactUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const META_AI_CONTACT = {
  uid: 'meta-ai',
  displayName: 'Meta AI',
  email: 'metaai@whatsapp.com',
  photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=MetaAI',
};

export function NewChatModal({ isOpen, onClose }: NewChatModalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState<ContactUser[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<ContactUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<ContactUser[]>([]);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [groupName, setGroupName] = useState('');

  // Fetch all users except current user
  useEffect(() => {
    if (!isOpen || !user) return;

    const fetchUsers = async () => {
      setLoading(true);
      try {
        const usersQuery = query(
          collection(db, 'users'),
          where('uid', '!=', user.uid)
        );
        const snapshot = await getDocs(usersQuery);
        const users = snapshot.docs.map((doc) => doc.data() as ContactUser);
        // Add Meta AI
        setAllUsers([META_AI_CONTACT, ...users]);
        setFilteredUsers([META_AI_CONTACT, ...users]);
      } catch (error) {
        console.error('Error fetching users:', error);
        toast.error('Failed to load contacts');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [isOpen, user]);

  // Handle search
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const filtered = allUsers.filter(
      (user) =>
        user.displayName.toLowerCase().includes(query.toLowerCase()) ||
        user.email.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredUsers(filtered);
  };

  // Start direct chat
  const startDirectChat = async (otherUser: ContactUser) => {
    if (!user) return;

    try {
      // For Meta AI
      if (otherUser.uid === 'meta-ai') {
        navigate('/chat/meta-ai');
        onClose();
        return;
      }

      // Check if chat already exists
      const existingQuery = query(
        collection(db, 'chats'),
        where('participants', 'array-contains', user.uid)
      );
      const existingSnapshot = await getDocs(existingQuery);
      let existingChatId = null;

      for (const doc of existingSnapshot.docs) {
        const data = doc.data();
        if (
          data.participants.includes(user.uid) &&
          data.participants.includes(otherUser.uid) &&
          data.participants.length === 2
        ) {
          existingChatId = doc.id;
          break;
        }
      }

      if (existingChatId) {
        navigate(`/chat/${existingChatId}`);
        onClose();
        return;
      }

      // Create new chat
      const chatsRef = collection(db, 'chats');
      const newChat = await addDoc(chatsRef, {
        participants: [user.uid, otherUser.uid],
        createdAt: serverTimestamp(),
        lastMessage: '',
        lastMessageTime: serverTimestamp(),
      });

      navigate(`/chat/${newChat.id}`);
      onClose();
    } catch (error) {
      console.error('Error starting chat:', error);
      toast.error('Failed to start chat');
    }
  };

  // Create group
  const createGroup = async () => {
    if (!groupName.trim() || selectedUsers.length < 2) {
      toast.error('Group name and at least 2 members required');
      return;
    }

    try {
      setIsCreatingGroup(true);
      const chatsRef = collection(db, 'chats');
      const participants = [user!.uid, ...selectedUsers.map((u) => u.uid)];
      const newGroup = await addDoc(chatsRef, {
        participants,
        groupName,
        isGroup: true,
        createdAt: serverTimestamp(),
        lastMessage: '',
        lastMessageTime: serverTimestamp(),
      });

      navigate(`/chat/${newGroup.id}`);
      onClose();
      toast.success('Group created');
    } catch (error) {
      console.error('Error creating group:', error);
      toast.error('Failed to create group');
    } finally {
      setIsCreatingGroup(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Start a Conversation</DialogTitle>
          <DialogDescription>
            Choose how you want to connect
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="direct" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="direct">Direct Chat</TabsTrigger>
            <TabsTrigger value="group">New Group</TabsTrigger>
          </TabsList>

          {/* Direct Chat Tab */}
          <TabsContent value="direct" className="space-y-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <Input
                placeholder="Search contacts..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <ScrollArea className="h-96 pr-4">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="animate-spin text-green-600" />
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  No contacts found
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((contact) => (
                    <button
                      key={contact.uid}
                      onClick={() => startDirectChat(contact)}
                      className="w-full p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors flex gap-3 text-left"
                    >
                      <Avatar>
                        <AvatarImage src={contact.photoURL} />
                        <AvatarFallback>{contact.displayName[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white truncate">
                          {contact.displayName}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                          {contact.email}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          {/* Group Tab */}
          <TabsContent value="group" className="space-y-3">
            <Input
              placeholder="Group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />

            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <Input
                placeholder="Add members..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Selected Members */}
            {selectedUsers.length > 0 && (
              <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                <p className="text-sm font-medium mb-2">
                  Members ({selectedUsers.length})
                </p>
                <div className="flex gap-2 flex-wrap">
                  {selectedUsers.map((user) => (
                    <div
                      key={user.uid}
                      className="bg-green-100 dark:bg-green-900 text-green-900 dark:text-green-100 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                    >
                      {user.displayName}
                      <button
                        onClick={() =>
                          setSelectedUsers(selectedUsers.filter((u) => u.uid !== user.uid))
                        }
                        className="hover:bg-green-200 dark:hover:bg-green-800 rounded-full"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ScrollArea className="h-64 pr-4">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="animate-spin text-green-600" />
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((contact) => {
                    const isSelected = selectedUsers.some((u) => u.uid === contact.uid);
                    return (
                      <button
                        key={contact.uid}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedUsers(selectedUsers.filter((u) => u.uid !== contact.uid));
                          } else {
                            setSelectedUsers([...selectedUsers, contact]);
                          }
                        }}
                        className="w-full p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors flex gap-3 text-left"
                      >
                        <Avatar>
                          <AvatarImage src={contact.photoURL} />
                          <AvatarFallback>{contact.displayName[0]}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 dark:text-white truncate">
                            {contact.displayName}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                            {contact.email}
                          </p>
                        </div>
                        {isSelected && (
                          <CheckCircle size={20} className="text-green-600 mt-2" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>

            <Button
              onClick={createGroup}
              disabled={isCreatingGroup || selectedUsers.length < 2 || !groupName.trim()}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              {isCreatingGroup ? (
                <>
                  <Loader2 className="mr-2 animate-spin" size={16} />
                  Creating...
                </>
              ) : (
                'Create Group'
              )}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
