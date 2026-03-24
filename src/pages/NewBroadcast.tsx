import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Radio,
  HelpCircle,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';
import { toast } from 'sonner';

interface User {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
}

export default function NewBroadcast() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Mock users data
    const mockUsers: User[] = [
      {
        uid: '1',
        name: 'John Doe',
        email: 'john@example.com',
        photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
      },
      {
        uid: '2',
        name: 'Jane Smith',
        email: 'jane@example.com',
        photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane',
      },
      {
        uid: '3',
        name: 'Mike Johnson',
        email: 'mike@example.com',
        photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike',
      },
      {
        uid: '4',
        name: 'Sarah Williams',
        email: 'sarah@example.com',
        photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
      },
      {
        uid: '5',
        name: 'Tom Brown',
        email: 'tom@example.com',
        photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Tom',
      },
    ];

    setAllUsers(mockUsers);
    setFilteredUsers(mockUsers);
  }, []);

  const handleSelectUser = (user: User) => {
    if (selectedUsers.find((u) => u.uid === user.uid)) {
      setSelectedUsers(selectedUsers.filter((u) => u.uid !== user.uid));
    } else {
      setSelectedUsers([...selectedUsers, user]);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim()) {
      const filtered = allUsers.filter(
        (u) =>
          u.name.toLowerCase().includes(value.toLowerCase()) ||
          u.email.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredUsers(filtered);
    } else {
      setFilteredUsers(allUsers);
    }
  };

  const createBroadcast = async () => {
    if (selectedUsers.length === 0) {
      toast.error('Please select at least one recipient');
      return;
    }

    setLoading(true);
    try {
      // In a real app, save to Firebase
      const broadcastData = {
        recipients: selectedUsers.map((u) => u.uid),
        createdBy: user?.uid,
        createdAt: new Date().toISOString(),
      };

      console.log('Creating broadcast:', broadcastData);
      toast.success('Broadcast list created successfully!');
      navigate('/');
    } catch (error) {
      console.error('Error creating broadcast:', error);
      toast.error('Failed to create broadcast');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">New Broadcast</h2>
          <HoverCard>
            <HoverCardTrigger asChild>
              <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                <HelpCircle size={18} className="text-gray-600 dark:text-gray-400" />
              </button>
            </HoverCardTrigger>
            <HoverCardContent className="w-64">
              <div className="space-y-2">
                <p className="font-semibold text-sm">About Broadcast Lists</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Send messages to multiple people without creating a group. Recipients
                  won't see who else received the message.
                </p>
              </div>
            </HoverCardContent>
          </HoverCard>
        </div>

        <div className="relative">
          <Search size={18} className="absolute left-3 top-3 text-gray-400" />
          <Input
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Recipients List */}
      <ScrollArea className="flex-1">
        {filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4 p-8">
            <Radio size={64} className="text-gray-400" />
            <p className="text-gray-600 dark:text-gray-400 text-center">
              No contacts found
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredUsers.map((other_user) => {
              const isSelected = selectedUsers.some((u) => u.uid === other_user.uid);
              return (
                <div
                  key={other_user.uid}
                  onClick={() => handleSelectUser(other_user)}
                  className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Checkbox checked={isSelected} onChange={() => {}} />
                    <Avatar>
                      <AvatarImage src={other_user.photoURL} />
                      <AvatarFallback>{other_user.name[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium">{other_user.name}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {other_user.email}
                      </p>
                    </div>
                    {isSelected && (
                      <CheckCircle size={20} className="text-green-600" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* Selected Recipients Summary */}
      {selectedUsers.length > 0 && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-green-50 dark:bg-gray-700">
          <p className="text-sm font-medium mb-2">
            {selectedUsers.length} recipient{selectedUsers.length !== 1 ? 's' : ''} selected
          </p>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {selectedUsers.map((recipient) => (
              <div key={recipient.uid} className="flex-shrink-0">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={recipient.photoURL} />
                  <AvatarFallback>{recipient.name[0]}</AvatarFallback>
                </Avatar>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
        <Button
          onClick={createBroadcast}
          disabled={loading || selectedUsers.length === 0}
          className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 animate-spin" size={18} />
              Creating...
            </>
          ) : (
            <>
              <Radio className="mr-2" size={18} />
              Create Broadcast
            </>
          )}
        </Button>
        <Button variant="outline" onClick={() => navigate('/')} className="w-full">
          Cancel
        </Button>
      </div>
    </div>
  );
}
