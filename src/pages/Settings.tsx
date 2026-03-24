import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  User,
  Bell,
  Lock,
  Database,
  HelpCircle,
  LogOut,
  Upload,
  FileText,
  Shield,
  Smartphone,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface SettingGroup {
  id: string;
  title: string;
  icon: React.ReactNode;
  description: string;
}

export default function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Profile settings
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Notification settings
  const [notifyMessages, setNotifyMessages] = useState(true);
  const [notifyCalls, setNotifyCalls] = useState(true);
  const [notifyGroups, setNotifyGroups] = useState(true);

  // Privacy settings
  const [lastSeen, setLastSeen] = useState('Everyone');
  const [profilePhoto, setProfilePhoto] = useState('Everyone');
  const [onlineStatus, setOnlineStatus] = useState('Everyone');

  const settingGroups: SettingGroup[] = [
    {
      id: 'profile',
      title: 'Profile',
      icon: <User size={20} />,
      description: 'Change your name and photo',
    },
    {
      id: 'privacy',
      title: 'Privacy',
      icon: <Lock size={20} />,
      description: 'Control who sees your info',
    },
    {
      id: 'notifications',
      title: 'Notifications',
      icon: <Bell size={20} />,
      description: 'Manage notification settings',
    },
    {
      id: 'storage',
      title: 'Storage and Data',
      icon: <Database size={20} />,
      description: 'Manage storage usage',
    },
    {
      id: 'linked-devices',
      title: 'Linked Devices',
      icon: <Smartphone size={20} />,
      description: 'Manage connected devices',
    },
    {
      id: 'help',
      title: 'Help',
      icon: <HelpCircle size={20} />,
      description: 'Get help and support',
    },
  ];

  const handleSaveProfile = async () => {
    setIsLoading(true);
    try {
      // In a real app, update Firebase user profile
      toast.success('Profile updated successfully!');
      setIsEditingProfile(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/auth');
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Error logging out:', error);
      toast.error('Failed to logout');
    }
  };

  const uploadProfilePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    try {
      setIsLoading(true);
      
      // Upload to Firebase Storage
      const storageRef = ref(storage, `profilePhotos/${user.uid}/${Date.now()}`);
      await uploadBytes(storageRef, file);
      const photoURL = await getDownloadURL(storageRef);
      
      // Update user profile in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, {
        photoURL: photoURL,
      });
      
      toast.success('Profile photo updated!');
    } catch (error) {
      console.error('Error uploading photo:', error);
      toast.error('Failed to upload photo');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold">Settings</h2>
      </div>

      <ScrollArea className="flex-1">
        {/* Profile Preview */}
        {!activeSection && (
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-green-50 to-teal-50 dark:from-gray-700 dark:to-gray-600">
            <div className="flex items-center gap-4">
              <Avatar className="w-16 h-16">
                <AvatarImage src={user?.photoURL} />
                <AvatarFallback className="text-2xl">{user?.displayName?.[0] || 'U'}</AvatarFallback>
              </Avatar>

              <div className="flex-1">
                <p className="font-bold text-lg">{user?.displayName || 'User'}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">{user?.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Settings List */}
        {!activeSection && (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {settingGroups.map((group) => (
              <button
                key={group.id}
                onClick={() => setActiveSection(group.id)}
                className="w-full p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="text-green-600 dark:text-green-400">{group.icon}</div>
                  <div className="text-left">
                    <p className="font-medium">{group.title}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {group.description}
                    </p>
                  </div>
                </div>
                <ChevronRight size={20} className="text-gray-400" />
              </button>
            ))}
          </div>
        )}

        {/* Profile Section */}
        {activeSection === 'profile' && (
          <div className="space-y-6 p-4">
            <div className="text-center">
              <Avatar className="w-24 h-24 mx-auto mb-4">
                <AvatarImage src={user?.photoURL} />
                <AvatarFallback className="text-4xl">{user?.displayName?.[0] || 'U'}</AvatarFallback>
              </Avatar>
              <label htmlFor="photo-upload">
                <Button asChild variant="outline" size="sm">
                  <span>
                    <Upload size={16} className="mr-2" />
                    Change Photo
                  </span>
                </Button>
              </label>
              <input
                id="photo-upload"
                type="file"
                accept="image/*"
                onChange={uploadProfilePhoto}
                className="hidden"
              />
            </div>

            {!isEditingProfile ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Name</p>
                  <p className="font-medium">{user?.displayName || 'Not set'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Bio</p>
                  <p className="font-medium">{bio || 'Not set'}</p>
                </div>
                <Button
                  onClick={() => setIsEditingProfile(true)}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  Edit Profile
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Name</label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Bio</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Your bio"
                    className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                    rows={3}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsEditingProfile(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveProfile}
                    disabled={isLoading}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 animate-spin" size={16} />
                        Saving...
                      </>
                    ) : (
                      'Save'
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Privacy Section */}
        {activeSection === 'privacy' && (
          <div className="space-y-4 p-4 divide-y divide-gray-200 dark:divide-gray-700">
            <div>
              <p className="font-semibold mb-3">Who can see your info</p>
            </div>

            <div className="py-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Last Seen</p>
                <select
                  value={lastSeen}
                  onChange={(e) => setLastSeen(e.target.value)}
                  className="bg-transparent border border-gray-300 dark:border-gray-600 rounded px-2 py-1"
                >
                  <option>Everyone</option>
                  <option>My Contacts</option>
                  <option>Nobody</option>
                </select>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Control who can see when you're online
              </p>
            </div>

            <div className="py-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Profile Photo</p>
                <select
                  value={profilePhoto}
                  onChange={(e) => setProfilePhoto(e.target.value)}
                  className="bg-transparent border border-gray-300 dark:border-gray-600 rounded px-2 py-1"
                >
                  <option>Everyone</option>
                  <option>My Contacts</option>
                  <option>Nobody</option>
                </select>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Control who can see your profile photo
              </p>
            </div>

            <div className="py-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Online Status</p>
                <select
                  value={onlineStatus}
                  onChange={(e) => setOnlineStatus(e.target.value)}
                  className="bg-transparent border border-gray-300 dark:border-gray-600 rounded px-2 py-1"
                >
                  <option>Everyone</option>
                  <option>My Contacts</option>
                  <option>Nobody</option>
                </select>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Control who can see when you're online
              </p>
            </div>
          </div>
        )}

        {/* Notifications Section */}
        {activeSection === 'notifications' && (
          <div className="space-y-4 p-4 divide-y divide-gray-200 dark:divide-gray-700">
            <div className="py-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Messages</p>
                <Switch checked={notifyMessages} onCheckedChange={setNotifyMessages} />
              </div>
            </div>

            <div className="py-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Calls</p>
                <Switch checked={notifyCalls} onCheckedChange={setNotifyCalls} />
              </div>
            </div>

            <div className="py-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">Group Messages</p>
                <Switch checked={notifyGroups} onCheckedChange={setNotifyGroups} />
              </div>
            </div>
          </div>
        )}

        {/* Storage Section */}
        {activeSection === 'storage' && (
          <div className="space-y-4 p-4">
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <p className="font-semibold mb-2">Storage Usage</p>
              <p className="text-2xl font-bold text-green-600 mb-1">0.5 GB</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                You're using 0.5 GB of 15 GB available
              </p>
            </div>

            <div className="py-4 border-t border-gray-200 dark:border-gray-700">
              <p className="font-semibold mb-3">Storage Tips</p>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li>• Delete old chats to free up storage</li>
                <li>• Disable auto-download of media</li>
                <li>• Clear app cache periodically</li>
              </ul>
            </div>
          </div>
        )}

        {/* Linked Devices Section */}
        {activeSection === 'linked-devices' && (
          <div className="space-y-4 p-4">
            <div className="text-center py-8">
              <Smartphone size={48} className="mx-auto mb-4 text-gray-400" />
              <p className="font-semibold mb-2">No Linked Devices</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Link your account to other devices
              </p>
              <Button
                className="bg-green-600 hover:bg-green-700"
                onClick={() => navigate('/linked-devices')}
              >
                Link Device
              </Button>
            </div>
          </div>
        )}

        {/* Help Section */}
        {activeSection === 'help' && (
          <div className="space-y-4 p-4">
            <div className="space-y-3">
              <button className="w-full p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <p className="font-medium">Report a Problem</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Report issues or bugs
                </p>
              </button>
              <button className="w-full p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <p className="font-medium">FAQ</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Frequently asked questions
                </p>
              </button>
              <button className="w-full p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <p className="font-medium">Privacy Policy</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  View our privacy policy
                </p>
              </button>
              <button className="w-full p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <p className="font-medium">Terms of Service</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  View terms and conditions
                </p>
              </button>
            </div>
          </div>
        )}

        {/* Logout Button */}
        {activeSection && (
          <div className="p-4">
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full text-red-600 hover:text-red-700 border-red-300"
            >
              <LogOut size={16} className="mr-2" />
              Logout
            </Button>
          </div>
        )}
      </ScrollArea>

      {/* Back Button */}
      {activeSection && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <Button
            variant="outline"
            onClick={() => setActiveSection(null)}
            className="w-full"
          >
            ← Back
          </Button>
        </div>
      )}
    </div>
  );
}
