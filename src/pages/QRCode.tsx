import { useState, useRef, useEffect } from 'react';
import { QrCode, Copy, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import * as QRCodeLib from 'qrcode';

export default function QRCodeLogin() {
  const navigate = useNavigate();
  const [qrCode] = useState(
    `CH_DEVICE_${Date.now()}`
  );
  const [copiedCode, setCopiedCode] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(false);
  const [qrReady, setQrReady] = useState(false);

  // Generate QR code on mount
  useEffect(() => {
    if (canvasRef.current && qrCode) {
      QRCodeLib.toCanvas(canvasRef.current, qrCode, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'H',
      })
        .then(() => setQrReady(true))
        .catch((err) => {
          console.error('Failed to generate QR code:', err);
          toast.error('Failed to generate QR code');
        });
    }
  }, [qrCode]);

  const copyCode = () => {
    navigator.clipboard.writeText(qrCode);
    setCopiedCode(qrCode);
    setTimeout(() => setCopiedCode(''), 2000);
    toast.success('Code copied!');
  };

  const simulateLogin = () => {
    setLoading(true);
    setTimeout(() => {
      toast.success('Device linked successfully!');
      navigate('/');
    }, 2000);
  };

  return (
    <div className="max-w-2xl mx-auto p-4 h-full flex flex-col items-center justify-center">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 max-w-md w-full">
        <div className="text-center">
          <QrCode size={64} className="mx-auto mb-4 text-green-600" />
          <h1 className="text-2xl font-bold mb-2">Link Device</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Scan QR code or enter the device code on your other device
          </p>
        </div>

        {/* QR Code */}
        <div className="bg-white dark:bg-gray-600 rounded-lg p-6 mb-6 flex items-center justify-center border-2 border-gray-200 dark:border-gray-500">
          {!qrReady ? (
            <Loader2 className="animate-spin text-green-600" size={40} />
          ) : (
            <canvas
              ref={canvasRef}
              className="w-auto h-auto max-w-xs"
              style={{ imageRendering: 'pixelated' }}
            />
          )}
        </div>

        {/* Device Code */}
        <div className="mb-6 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
          <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 uppercase">
            Device Code
          </p>
          <div className="flex items-center justify-between gap-2">
            <code className="text-sm font-mono bg-white dark:bg-gray-800 px-2 py-1 rounded flex-1 truncate">
              {qrCode}
            </code>
            <button
              onClick={copyCode}
              className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
            >
              {copiedCode ? (
                <Check size={16} className="text-green-600" />
              ) : (
                <Copy size={16} />
              )}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            onClick={simulateLogin}
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 animate-spin" size={18} />
                Linking...
              </>
            ) : (
              'Link Device'
            )}
          </Button>

          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="w-full"
          >
            Back
          </Button>
        </div>

        {/* Instructions */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <p className="text-sm text-blue-900 dark:text-blue-100">
            <span className="font-semibold">How it works:</span> Open ConnectHub on another device and go to Settings → Linked Devices to scan this QR code or enter the device code.
          </p>
        </div>
      </div>
    </div>
  );
}
