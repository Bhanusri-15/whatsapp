import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  UserPlus,
  ArrowLeft,
  Loader2,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface User {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

export default function NewGroup() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<'select' | 'details'>('select');
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    const filtered = allUsers.filter(
      (u) =>
        !selectedMembers.find((s) => s.uid === u.uid) &&
        (u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          u.email.toLowerCase().includes(searchQuery.toLowerCase()))
    );
    setFilteredUsers(filtered);
  }, [searchQuery, allUsers, selectedMembers]);

  const fetchUsers = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'users'), where('uid', '!=', user.uid));
      const snapshot = await getDocs(q);
      setAllUsers(snapshot.docs.map((doc) => doc.data() as User));
      setFilteredUsers(snapshot.docs.map((doc) => doc.data() as User));
    } catch (error) {
      console.error('Error fetching users:', error);
      // Use mock data if Firestore fails
      const mockUsers: User[] = [
        {
          uid: '1',
          displayName: 'John Doe',
          email: 'john@example.com',
          photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
        },
        {
          uid: '2',
          displayName: 'Jane Smith',
          email: 'jane@example.com',
          photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane',
        },
      ];
      setAllUsers(mockUsers);
      setFilteredUsers(mockUsers);
    } finally {
      setLoading(false);
    }
  };

  const toggleUser = (u: User) => {
    if (selectedMembers.find((s) => s.uid === u.uid)) {
      setSelectedMembers(selectedMembers.filter((s) => s.uid !== u.uid));
    } else {
      setSelectedMembers([...selectedMembers, u]);
    }
  };

  const createGroup = async () => {
    if (!groupName.trim() || selectedMembers.length < 1) {
      toast.error('Group name and at least 1 member required');
      return;
    }

    setCreating(true);
    try {
      const participants = [user!.uid, ...selectedMembers.map((u) => u.uid)];
      const chatsRef = collection(db, 'chats');
      const newGroup = await addDoc(chatsRef, {
        groupName,
        isGroup: true,
        participants,
        createdAt: serverTimestamp(),
        lastMessage: '',
        lastMessageTime: serverTimestamp(),
      });

      toast.success('Group created!');
      navigate(`/chat/${newGroup.id}`);
    } catch (error) {
      console.error('Error creating group:', error);
      toast.error('Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  if (step === 'select') {
    return (
      <div className="max-w-2xl mx-auto h-full flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/')}
          >
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h1 className="text-lg font-bold">New Group</h1>
            <p className="text-xs text-gray-500">Select members to add</p>
          </div>
        </div>

        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <Input
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {selectedMembers.length > 0 && (
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <p className="text-sm font-medium mb-2">
              Selected members ({selectedMembers.length})
            </p>
            <div className="flex gap-2 flex-wrap">
              {selectedMembers.map((u) => (
                <div
                  key={u.uid}
                  className="bg-green-100 dark:bg-green-900 text-green-900 dark:text-green-100 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                >
                  {u.displayName}
                  <button
                    onClick={() => toggleUser(u)}
                    className="hover:bg-green-200 dark:hover:bg-green-800 rounded-full"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <ScrollArea className="flex-1">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="animate-spin text-green-600" size={32} />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              No contacts found
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredUsers.map((u) => (
                <button
                  key={u.uid}
                  onClick={() => toggleUser(u)}
                  className="w-full p-3 hover:bg-gray-100 dark:hover:bg-gray-800 flex gap-3 items-center transition-colors text-left"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={u.photoURL} />
                    <AvatarFallback>{u.displayName[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{u.displayName}</p>
                    <p className="text-xs text-gray-500 truncate">{u.email}</p>
                  </div>
                  {selectedMembers.find((s) => s.uid === u.uid) && (
                    <Check size={20} className="text-green-600 flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <Button
            onClick={() => setStep('details')}
            disabled={selectedMembers.length === 0}
            className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50"
          >
            Next
          </Button>
        </div>
      </div>
    );
  }

  // Details Step
  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep('select')}
        >
          <ArrowLeft size={20} />
        </Button>
        <h1 className="text-lg font-bold">Group Details</h1>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-4">
        <div>
          <label className="text-sm font-medium">Group Subject</label>
          <Input
            placeholder="Enter group name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            autoFocus
          />
        </div>

        <div>
          <p className="text-sm font-medium mb-3">
            Members ({selectedMembers.length})
          </p>
          <div className="space-y-2">
            {selectedMembers.map((u) => (
              <div key={u.uid} className="flex items-center gap-3 p-2 bg-gray-100 dark:bg-gray-800 rounded">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={u.photoURL} />
                  <AvatarFallback>{u.displayName[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{u.displayName}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-gray-200 dark:border-gray-700 gap-2 flex">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => setStep('select')}
        >
          Back
        </Button>
        <Button
          onClick={createGroup}
          disabled={!groupName.trim() || creating}
          className="flex-1 bg-green-600 hover:bg-green-700"
        >
          {creating ? 'Creating...' : 'Create Group'}
        </Button>
      </div>
    </div>
  );
}
