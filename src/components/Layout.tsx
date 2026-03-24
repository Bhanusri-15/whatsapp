import { ReactNode, useState } from 'react';
import { 
  Menu, 
  QrCode, 
  Camera as CameraIcon, 
  MessageCircle, 
  Phone, 
  Users, 
  RefreshCw,
  Settings as SettingsIcon,
  LogOut,
  Plus,
  Radio,
  Smartphone
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button';

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const navItems = [
    { icon: MessageCircle, label: 'Chats', path: '/' },
    { icon: CameraIcon, label: 'Camera', path: '/camera' },
    { icon: Phone, label: 'Calls', path: '/calls' },
    { icon: Users, label: 'Communities', path: '/communities' },
    { icon: RefreshCw, label: 'Updates', path: '/updates' },
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-green-500 to-teal-500 text-white p-4 shadow-lg">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold tracking-wide">ConnectHub</h1>
          
          <div className="flex items-center gap-4">
            <Button
              size="icon"
              variant="ghost"
              className="text-white hover:bg-green-600"
              onClick={() => navigate('/qrcode')}
            >
              <QrCode size={20} />
            </Button>
            
            <Button
              size="icon"
              variant="ghost"
              className="text-white hover:bg-green-600"
              onClick={() => navigate('/camera')}
            >
              <CameraIcon size={20} />
            </Button>

            <DropdownMenu open={showMenu} onOpenChange={setShowMenu}>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-white hover:bg-green-600"
                >
                  <Menu size={20} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => navigate('/new-group')}>
                  <Plus size={16} className="mr-2" />
                  New Group
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/new-broadcast')}>
                  <Radio size={16} className="mr-2" />
                  New Broadcast
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/linked-devices')}>
                  <Smartphone size={16} className="mr-2" />
                  Linked Devices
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
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-lg">
        <div className="flex items-center justify-center max-w-6xl mx-auto h-16 gap-4 sm:gap-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-lg transition-colors ${
                  active
                    ? 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-gray-700'
                    : 'text-gray-600 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400'
                }`}
                title={item.label}
              >
                <Icon size={24} />
                <span className="text-xs font-medium hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
