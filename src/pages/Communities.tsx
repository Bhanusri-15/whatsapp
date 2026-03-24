import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  Users,
  Plus,
  Search,
  Lock,
  Globe,
  MessageCircle,
  Settings,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';

interface Community {
  id: string;
  name: string;
  description: string;
  avatar?: string;
  memberCount: number;
  isPrivate: boolean;
  isMember: boolean;
}

export default function Communities() {
  const { user } = useAuth();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredCommunities, setFilteredCommunities] = useState<Community[]>([]);
  const [activeTab, setActiveTab] = useState<'joined' | 'explore'>('joined');
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [communityName, setCommunityName] = useState('');
  const [communityDescription, setCommunityDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    fetchCommunities();
  }, [user]);

  useEffect(() => {
    filterCommunities();
  }, [communities, searchQuery, activeTab]);

  const fetchCommunities = async () => {
    try {
      // Mock communities for demonstration
      const mockCommunities: Community[] = [
        {
          id: '1',
          name: 'React Developers',
          description: 'A community for React developers to share knowledge',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=React',
          memberCount: 1250,
          isPrivate: false,
          isMember: true,
        },
        {
          id: '2',
          name: 'Web Design',
          description: 'Share your design work and get feedback',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Design',
          memberCount: 850,
          isPrivate: false,
          isMember: true,
        },
        {
          id: '3',
          name: 'Tech Startup',
          description: 'Private community for startup founders',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Startup',
          memberCount: 125,
          isPrivate: true,
          isMember: false,
        },
        {
          id: '4',
          name: 'AI & Machine Learning',
          description: 'Discuss the latest trends in AI/ML',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=AI',
          memberCount: 2000,
          isPrivate: false,
          isMember: false,
        },
      ];
      setCommunities(mockCommunities);
    } catch (error) {
      console.error('Error fetching communities:', error);
      toast.error('Failed to load communities');
    } finally {
      setLoading(false);
    }
  };

  const filterCommunities = () => {
    let filtered = communities;

    if (activeTab === 'joined') {
      filtered = filtered.filter((c) => c.isMember);
    } else {
      filtered = filtered.filter((c) => !c.isMember);
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredCommunities(filtered);
  };

  const createCommunity = async () => {
    if (!communityName.trim()) {
      toast.error('Community name is required');
      return;
    }

    try {
      // In a real app, this would save to Firebase
      const newCommunity: Community = {
        id: Date.now().toString(),
        name: communityName,
        description: communityDescription,
        memberCount: 1,
        isPrivate,
        isMember: true,
      };

      setCommunities([...communities, newCommunity]);
      setShowCreateDialog(false);
      setCommunityName('');
      setCommunityDescription('');
      setIsPrivate(false);
      toast.success('Community created successfully!');
    } catch (error) {
      console.error('Error creating community:', error);
      toast.error('Failed to create community');
    }
  };

  const joinCommunity = (community: Community) => {
    try {
      setCommunities(
        communities.map((c) =>
          c.id === community.id ? { ...c, isMember: true } : c
        )
      );
      toast.success(`Joined ${community.name}!`);
    } catch (error) {
      console.error('Error joining community:', error);
      toast.error('Failed to join community');
    }
  };

  const leaveCommunity = (community: Community) => {
    try {
      setCommunities(
        communities.map((c) =>
          c.id === community.id ? { ...c, isMember: false } : c
        )
      );
      toast.success(`Left ${community.name}`);
    } catch (error) {
      console.error('Error leaving community:', error);
      toast.error('Failed to leave community');
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Communities</h2>
          <Button
            onClick={() => setShowCreateDialog(true)}
            className="bg-green-600 hover:bg-green-700"
            size="sm"
          >
            <Plus size={16} className="mr-1" />
            Create
          </Button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search size={18} className="absolute left-3 top-3 text-gray-400" />
          <Input
            placeholder="Search communities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          <Button
            variant={activeTab === 'joined' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('joined')}
            className={activeTab === 'joined' ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            My Communities
          </Button>
          <Button
            variant={activeTab === 'explore' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('explore')}
            className={activeTab === 'explore' ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            Explore
          </Button>
        </div>
      </div>

      {/* Communities List */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-green-600" size={32} />
          </div>
        ) : filteredCommunities.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
            <Users size={64} className="text-gray-400" />
            <p className="text-gray-600 dark:text-gray-400 text-center">
              {activeTab === 'joined'
                ? 'You haven\'t joined any communities yet'
                : 'No communities found'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredCommunities.map((community) => (
              <div
                key={community.id}
                className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <Avatar className="mt-1">
                      <AvatarImage src={community.avatar} />
                      <AvatarFallback>{community.name[0]}</AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-bold truncate">{community.name}</p>
                        {community.isPrivate && (
                          <Lock size={14} className="text-gray-600 dark:text-gray-400" />
                        )}
                        {!community.isPrivate && (
                          <Globe size={14} className="text-gray-600 dark:text-gray-400" />
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {community.description}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                        {community.memberCount.toLocaleString()} members
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {community.isMember ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => leaveCommunity(community)}
                        >
                          Leave
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-green-600 hover:bg-green-50 dark:hover:bg-gray-600"
                        >
                          <MessageCircle size={18} />
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => joinCommunity(community)}
                      >
                        Join
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Create Community Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Community</DialogTitle>
            <DialogDescription>Set up a new community for your group</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Community Name</label>
              <Input
                value={communityName}
                onChange={(e) => setCommunityName(e.target.value)}
                placeholder="Enter community name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Description</label>
              <textarea
                value={communityDescription}
                onChange={(e) => setCommunityDescription(e.target.value)}
                placeholder="Describe your community"
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white resize-none"
                rows={3}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="private"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="cursor-pointer"
              />
              <label htmlFor="private" className="text-sm cursor-pointer">
                Make this community private
              </label>
            </div>

            <Button
              onClick={createCommunity}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              Create
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
