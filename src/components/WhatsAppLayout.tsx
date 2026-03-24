import { useState } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  Menu,
  QrCode,
  Camera as CameraIcon,
  MessageCircle,
  RefreshCw,
  Users,
  Phone,
  LogOut,
  Settings as SettingsIcon,
  Search as SearchIcon,
  Loader2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function WhatsAppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, loading } = useAuth();
  const [showSearchMobile, setShowSearchMobile] = useState(false);

  const isHomeRoute = location.pathname === '/';
  const isAuthRoute = location.pathname === '/auth';
  const hasBottomNav = ['/', '/updates', '/calls', '/communities'].includes(location.pathname);

  const navItems = [
    { icon: MessageCircle, label: 'Chats', path: '/' },
    { icon: RefreshCw, label: 'Updates', path: '/updates' },
    { icon: Users, label: 'Communities', path: '/communities' },
    { icon: Phone, label: 'Calls', path: '/calls' },
  ];

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/auth');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-white dark:bg-gray-900">
        <Loader2 className="animate-spin text-green-600" size={40} />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-gray-900 overflow-hidden">
      {/* Header */}
      <header className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">WhatsApp</h1>

          <div className="flex items-center gap-2">
            {/* Search Icon (Mobile) */}
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowSearchMobile(!showSearchMobile)}
              className="md:hidden"
            >
              <SearchIcon size={20} className="text-gray-600 dark:text-gray-400" />
            </Button>

            {/* QR Code */}
            <Button
              size="icon"
              variant="ghost"
              onClick={() => navigate('/qrcode')}
              className="hidden sm:inline-flex"
            >
              <QrCode size={20} className="text-gray-600 dark:text-gray-400" />
            </Button>

            {/* Camera */}
            <Button
              size="icon"
              variant="ghost"
              onClick={() => navigate('/camera')}
              className="hidden sm:inline-flex"
            >
              <CameraIcon size={20} className="text-gray-600 dark:text-gray-400" />
            </Button>

            {/* Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                >
                  <Menu size={20} className="text-gray-600 dark:text-gray-400" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => navigate('/new-group')}>
                  👥 New group
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/new-broadcast')}>
                  📢 New broadcast
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/starred')}>
                  ⭐ Starred messages
                </DropdownMenuItem>
                <DropdownMenuItem>💳 Payments</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/linked-devices')}>
                  🔗 Linked devices
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <SettingsIcon size={16} className="mr-2" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-red-600">
                  <LogOut size={16} className="mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Search Bar (Desktop) */}
        {isHomeRoute && (
          <div className={`mt-3 ${showSearchMobile ? 'block' : 'hidden md:block'}`}>
            <div className="relative">
              <SearchIcon size={16} className="absolute left-3 top-3 text-gray-400" />
              <Input
                placeholder="Search or start new chat"
                className="pl-9 bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600"
              />
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      {hasBottomNav && (
        <nav className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-around h-16">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`flex flex-col items-center gap-1 py-2 ${
                    isActive
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <Icon size={20} />
                  <span className="text-xs">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
};
