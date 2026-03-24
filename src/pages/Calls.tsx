import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  Phone,
  Video,
  Clock,
  Users,
  Search,
  PhoneOff,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

interface CallLog {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  timestamp: string;
  duration: number;
  type: 'incoming' | 'outgoing' | 'missed';
  callType: 'voice' | 'video';
}

export default function Calls() {
  const { user } = useAuth();
  const [calls, setCalls] = useState<CallLog[]>([]);
  const [filteredCalls, setFilteredCalls] = useState<CallLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'missed'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCalls();
  }, [user]);

  const fetchCalls = async () => {
    try {
      // Mock data for demonstration
      const mockCalls: CallLog[] = [
        {
          id: '1',
          userId: 'user1',
          userName: 'John Doe',
          userAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          duration: 1200,
          type: 'outgoing',
          callType: 'voice',
        },
        {
          id: '2',
          userId: 'user2',
          userName: 'Jane Smith',
          userAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          duration: 0,
          type: 'missed',
          callType: 'voice',
        },
        {
          id: '3',
          userId: 'user3',
          userName: 'Mike Johnson',
          userAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike',
          timestamp: new Date(Date.now() - 86400000).toISOString(),
          duration: 3600,
          type: 'incoming',
          callType: 'video',
        },
      ];
      setCalls(mockCalls);
      filterCalls(mockCalls, '', activeTab);
    } catch (error) {
      console.error('Error fetching calls:', error);
      toast.error('Failed to load calls');
    } finally {
      setLoading(false);
    }
  };

  const filterCalls = (callsList: CallLog[], query: string, tab: string) => {
    let filtered = callsList;

    if (tab === 'missed') {
      filtered = filtered.filter((call) => call.type === 'missed');
    }

    if (query) {
      filtered = filtered.filter((call) =>
        call.userName.toLowerCase().includes(query.toLowerCase())
      );
    }

    setFilteredCalls(filtered);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    filterCalls(calls, value, activeTab);
  };

  const handleTabChange = (tab: 'all' | 'missed') => {
    setActiveTab(tab);
    filterCalls(calls, searchQuery, tab);
  };

  const formatDuration = (seconds: number) => {
    if (seconds === 0) return 'Missed';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const initiateCall = (call: CallLog, type: 'voice' | 'video') => {
    toast.info(`Initiating ${type} call with ${call.userName}...`);
    // In a real app, this would trigger WebRTC
  };

  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold mb-4">Calls</h2>

        {/* Search */}
        <div className="relative mb-4">
          <Search size={18} className="absolute left-3 top-3 text-gray-400" />
          <Input
            placeholder="Search calls..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          <Button
            variant={activeTab === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleTabChange('all')}
            className={activeTab === 'all' ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            All Calls
          </Button>
          <Button
            variant={activeTab === 'missed' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleTabChange('missed')}
            className={activeTab === 'missed' ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            Missed
          </Button>
        </div>
      </div>

      {/* Calls List */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-green-600" size={32} />
          </div>
        ) : filteredCalls.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
            <Phone size={64} className="text-gray-400" />
            <p className="text-gray-600 dark:text-gray-400 text-center">
              {activeTab === 'missed' ? 'No missed calls' : 'No calls yet'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredCalls.map((call) => (
              <div
                key={call.id}
                className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <Avatar>
                      <AvatarImage src={call.userAvatar} />
                      <AvatarFallback>{call.userName[0]}</AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{call.userName}</p>
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        {call.type === 'missed' && <span className="text-red-600">Missed</span>}
                        {call.type === 'outgoing' && <span>Outgoing</span>}
                        {call.type === 'incoming' && <span>Incoming</span>}
                        <span>•</span>
                        <span>{formatDuration(call.duration)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                      {formatTimestamp(call.timestamp)}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-green-600 hover:bg-green-50 dark:hover:bg-gray-600"
                        onClick={() => initiateCall(call, 'voice')}
                      >
                        <Phone size={18} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-green-600 hover:bg-green-50 dark:hover:bg-gray-600"
                        onClick={() => initiateCall(call, 'video')}
                      >
                        <Video size={18} />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
