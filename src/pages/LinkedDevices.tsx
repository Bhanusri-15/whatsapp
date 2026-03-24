import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  QrCode,
  Smartphone,
  Tablet,
  Monitor,
  LogOut,
  Clock,
  MapPin,
  Copy,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

interface LinkedDevice {
  id: string;
  name: string;
  type: 'phone' | 'tablet' | 'desktop';
  lastActive: string;
  location: string;
  browser?: string;
}

function generateQRCode(): string {
  // In a real app, generate actual QR code
  return 'data:image/svg+xml,%3Csvg width="200" height="200" xmlns="http://www.w3.org/2000/svg"%3E%3Crect width="200" height="200" fill="%23fff"/%3E%3C/svg%3E';
}

export default function LinkedDevices() {
  const { user } = useAuth();
  const [devices, setDevices] = useState<LinkedDevice[]>([
    {
      id: '1',
      name: 'My iPhone',
      type: 'phone',
      lastActive: new Date().toISOString(),
      location: 'New York, USA',
      browser: 'Safari',
    },
  ]);
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (showQRCode) {
      generateQRCode();
    }
  }, [showQRCode]);

  const handleLinkDevice = () => {
    setQrCode(`CH_${user?.uid}_${Date.now()}`);
    setShowQRCode(true);
    toast.info('Scan the QR code from another device to link it');
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
    toast.success('Code copied to clipboard');
  };

  const logoutDevice = (deviceId: string) => {
    setDevices(devices.filter((d) => d.id !== deviceId));
    toast.success('Device logged out');
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'phone':
        return <Smartphone size={24} />;
      case 'tablet':
        return <Tablet size={24} />;
      case 'desktop':
        return <Monitor size={24} />;
      default:
        return <Smartphone size={24} />;
    }
  };

  const formatLastActive = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);

    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold mb-2">Linked Devices</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Keep your account secure by managing your connected devices
        </p>
      </div>

      <ScrollArea className="flex-1">
        {/* Link Device Section */}
        <div className="p-4 bg-gradient-to-r from-green-50 to-teal-50 dark:from-gray-700 dark:to-gray-600 border-b border-gray-200 dark:border-gray-700">
          {!showQRCode ? (
            <div className="text-center">
              <QrCode size={48} className="mx-auto mb-3 text-green-600" />
              <h3 className="font-semibold mb-2">Link a New Device</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Scan the QR code from another device to link your account
              </p>
              <Button
                onClick={handleLinkDevice}
                className="bg-green-600 hover:bg-green-700"
              >
                Generate QR Code
              </Button>
            </div>
          ) : (
            <div className="text-center">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 inline-block mb-4">
                <canvas
                  ref={qrCanvasRef}
                  className="w-48 h-48"
                  style={{
                    background: '#fff',
                    padding: '10px',
                  }}
                />
              </div>

              <div className="mt-4 p-3 bg-white dark:bg-gray-700 rounded-lg">
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                  Device Code
                </p>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-sm font-mono bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded flex-1 truncate">
                    {qrCode}
                  </code>
                  <button
                    onClick={() => copyCode(qrCode)}
                    className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                  >
                    {copiedCode === qrCode ? (
                      <Check size={16} className="text-green-600" />
                    ) : (
                      <Copy size={16} />
                    )}
                  </button>
                </div>
              </div>

              <Button
                variant="outline"
                onClick={() => setShowQRCode(false)}
                className="w-full mt-4"
              >
                Cancel
              </Button>
            </div>
          )}
        </div>

        {/* Active Devices */}
        <div className="p-4">
          <h3 className="font-semibold mb-4">Active Devices</h3>

          {devices.length === 0 ? (
            <div className="text-center py-8">
              <Smartphone size={48} className="mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 dark:text-gray-400">
                No devices linked. Link a device to continue.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {devices.map((device) => (
                <div
                  key={device.id}
                  className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="text-green-600 dark:text-green-400">
                      {getDeviceIcon(device.type)}
                    </div>

                    <div className="flex-1">
                      <p className="font-semibold">{device.name}</p>

                      <div className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        <div className="flex items-center gap-2">
                          <Clock size={14} />
                          <span>
                            Last active: {formatLastActive(device.lastActive)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin size={14} />
                          <span>{device.location}</span>
                        </div>
                        {device.browser && (
                          <div className="text-xs">
                            Browser: {device.browser}
                          </div>
                        )}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50 dark:hover:bg-gray-600"
                      onClick={() => logoutDevice(device.id)}
                    >
                      <LogOut size={16} className="mr-1" />
                      Logout
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Security Tips */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold mb-3">Security Tips</h3>
          <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <li>• Regularly review linked devices</li>
            <li>• Logout from untrusted devices immediately</li>
            <li>• Use strong passwords on linked devices</li>
            <li>• Don't share your QR code with others</li>
            <li>• Keep your browser updated for security</li>
          </ul>
        </div>
      </ScrollArea>
    </div>
  );
}
