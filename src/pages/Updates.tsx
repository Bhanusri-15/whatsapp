import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  Plus,
  Radio,
  Eye,
  MoreVertical,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot, orderBy, where, Timestamp, getDocs } from 'firebase/firestore';

interface Status {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  image: string;
  caption?: string;
  createdAt: Timestamp;
  expiresAt: Date;
  viewers: string[];
}

interface Channel {
  id: string;
  name: string;
  description: string;
  avatar?: string;
  followerCount: number;
  isFollowing: boolean;
  isOfficial: boolean;
}

export default function Updates() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'status' | 'channels'>('status');
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<Status | null>(null);
  const [showViewer, setShowViewer] = useState(false);

  useEffect(() => {
    fetchUpdates();
  }, [user, activeTab]);

  const fetchUpdates = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (activeTab === 'status') {
        // Fetch statuses from Firestore
        const statusQuery = query(
          collection(db, 'statuses'),
          where('expiresAt', '>', new Date()),
          orderBy('expiresAt', 'desc')
        );

        const unsubscribe = onSnapshot(
          statusQuery,
          async (snapshot) => {
            const statusList: Status[] = [];

            for (const statusDoc of snapshot.docs) {
              const data = statusDoc.data();
              
              // Fetch user info for each status
              const userQuery = query(collection(db, 'users'), where('uid', '==', data.userId));
              const userSnap = await getDocs(userQuery);
              const userData = userSnap.docs[0]?.data();

              statusList.push({
                id: statusDoc.id,
                userId: data.userId,
                userName: userData?.displayName || userData?.email || 'Unknown',
                userAvatar: userData?.photoURL,
                image: data.image,
                caption: data.caption,
                createdAt: data.createdAt,
                expiresAt: data.expiresAt.toDate ? data.expiresAt.toDate() : new Date(data.expiresAt),
                viewers: data.viewers || [],
              });
            }

            setStatuses(statusList);
            setLoading(false);
          },
          (error) => {
            console.error('Error fetching statuses:', error);
            toast.error('Failed to load status updates');
            setLoading(false);
          }
        );

        return unsubscribe;
      } else {
        // Mock channel data (can be replaced with Firestore later)
        const mockChannels: Channel[] = [
          {
            id: 'ch1',
            name: 'Tech News Daily',
            description: 'Latest tech news and updates',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=TechNews',
            followerCount: 125000,
            isFollowing: true,
            isOfficial: true,
          },
          {
            id: 'ch2',
            name: 'Design Tips',
            description: 'UI/UX design tips and inspiration',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Design',
            followerCount: 45000,
            isFollowing: false,
            isOfficial: false,
          },
          {
            id: 'ch3',
            name: 'Developer Digest',
            description: 'Curated content for developers',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=DevDigest',
            followerCount: 89000,
            isFollowing: true,
            isOfficial: true,
          },
        ];
        setChannels(mockChannels);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching updates:', error);
      toast.error('Failed to load updates');
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp: any) => {
    const date = timestamp?.toDate?.() ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - date.getTime()) / 3600000);

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays}d ago`;
  };

  const formatViews = (count: number) => {
    if (count === 0) return 'No views';
    if (count === 1) return '1 view';
    if (count < 1000) return `${count} views`;
    return `${(count / 1000).toFixed(1)}K views`;
  };

  const followChannel = (channel: Channel) => {
    setChannels(
      channels.map((c) =>
        c.id === channel.id ? { ...c, isFollowing: true } : c
      )
    );
    toast.success(`Following ${channel.name}`);
  };

  const unfollowChannel = (channel: Channel) => {
    setChannels(
      channels.map((c) =>
        c.id === channel.id ? { ...c, isFollowing: false } : c
      )
    );
    toast.success(`Unfollowed ${channel.name}`);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Viewer Dialog */}
      <Dialog open={showViewer} onOpenChange={setShowViewer}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Status Viewers</DialogTitle>
            <DialogDescription>People who viewed your status</DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-64">
            {selectedStatus && selectedStatus.viewers.length > 0 ? (
              <div className="space-y-3 pr-4">
                {selectedStatus.viewers.map((viewerId, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-2">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback>{viewerId[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">{viewerId}</p>
                      <p className="text-xs text-gray-500">Viewed</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">No views yet</p>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold mb-4">Updates</h2>

        {/* Tabs */}
        <div className="flex gap-2">
          <Button
            variant={activeTab === 'status' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('status')}
            className={activeTab === 'status' ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            <Radio size={16} className="mr-2" />
            Status
          </Button>
          <Button
            variant={activeTab === 'channels' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('channels')}
            className={activeTab === 'channels' ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            <Radio size={16} className="mr-2" />
            Channels
          </Button>
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-green-600" size={32} />
          </div>
        ) : activeTab === 'status' ? (
          <div>
            {/* My Status */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold mb-2">My Status</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Tap to add a status
                  </p>
                </div>
                <Button
                  onClick={() => navigate('/camera')}
                  className="bg-green-600 hover:bg-green-700"
                  size="icon"
                >
                  <Plus size={20} />
                </Button>
              </div>
            </div>

            {/* Friend Status */}
            {statuses.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 gap-4 p-8">
                <Radio size={64} className="text-gray-400" />
                <p className="text-gray-600 dark:text-gray-400 text-center">
                  No status updates yet
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {statuses.map((status) => (
                  <div key={status.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <Avatar className="cursor-pointer">
                        <AvatarImage src={status.userAvatar} />
                        <AvatarFallback>{status.userName[0]}</AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <p className="font-semibold">{status.userName}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-500">
                          {formatTimestamp(status.createdAt)}
                        </p>
                        {status.caption && (
                          <p className="text-sm mt-2 text-gray-700 dark:text-gray-300">
                            {status.caption}
                          </p>
                        )}
                        {status.image && (
                          <img
                            src={status.image}
                            alt="Status"
                            className="mt-2 w-full max-h-48 object-cover rounded"
                          />
                        )}
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                          {formatViews(status.viewers.length)}
                        </p>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="ghost">
                            <MoreVertical size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setSelectedStatus(status);
                            setShowViewer(true);
                          }}>
                            <Eye size={16} className="mr-2" />
                            View Viewers
                          </DropdownMenuItem>
                          <DropdownMenuItem>Save</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {channels.map((channel) => (
              <div key={channel.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <Avatar>
                      <AvatarImage src={channel.avatar} />
                      <AvatarFallback>{channel.name[0]}</AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold truncate">{channel.name}</p>
                        {channel.isOfficial && (
                          <span className="text-blue-600 text-xs">✓</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {channel.description}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                        {channel.followerCount.toLocaleString()} followers
                      </p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant={channel.isFollowing ? 'outline' : 'default'}
                    onClick={() =>
                      channel.isFollowing
                        ? unfollowChannel(channel)
                        : followChannel(channel)
                    }
                    className={
                      !channel.isFollowing
                        ? 'bg-green-600 hover:bg-green-700'
                        : ''
                    }
                  >
                    {channel.isFollowing ? 'Following' : 'Follow'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
