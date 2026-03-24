import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  Camera as CameraIcon,
  Image as ImageIcon,
  X,
  Send,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function Camera() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<'camera' | 'gallery'>('camera');
  const [cameraReady, setCameraReady] = useState(false);
  const [uploadMode, setUploadMode] = useState<'status' | 'message'>('status');

  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } 
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          setCameraReady(true);
        }
      } catch (error) {
        console.error('Camera access denied:', error);
        toast.error('Cannot access camera. Please check permissions.');
      }
    };

    if (activeTab === 'camera' && !capturedImage) {
      startCamera();
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [activeTab, capturedImage, stream]);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.9);
        setCapturedImage(imageData);
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
        setStream(null);
        setCameraReady(false);
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file is an image
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        setCapturedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadToFirebase = async () => {
    if (!capturedImage || !user) return;

    setUploading(true);
    try {
      const storage = getStorage();
      const timestamp = Date.now();
      const filename = `${uploadMode}/${user.uid}/${timestamp}.jpg`;
      const storageRef = ref(storage, filename);

      // Convert data URL to blob
      const response = await fetch(capturedImage);
      const blob = await response.blob();

      // Upload to Firebase Storage
      await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
      const downloadURL = await getDownloadURL(storageRef);

      if (uploadMode === 'status') {
        // Save to Firestore statuses collection
        await addDoc(collection(db, 'statuses'), {
          userId: user.uid,
          image: downloadURL,
          caption: caption,
          createdAt: serverTimestamp(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
          viewers: [],
        });
        toast.success('Status shared successfully!');
      } else {
        // For message mode, store image data temporarily and navigate back
        sessionStorage.setItem('capturedImage', downloadURL);
        sessionStorage.setItem('imageCaption', caption);
        toast.success('Image ready to send!');
      }

      setCapturedImage(null);
      setCaption('');
      
      // Navigate back after a short delay
      setTimeout(() => {
        navigate(-1);
      }, 500);
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload. Please try again.');
    } finally {
      setUploading(false);
    }
  };


  return (
    <div className="max-w-4xl mx-auto p-4 h-full flex flex-col">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden flex-1 flex flex-col">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => {
              setCapturedImage(null);
              setCaption('');
              setActiveTab('camera');
            }}
            className={`flex-1 py-3 font-medium transition-colors ${
              activeTab === 'camera'
                ? 'text-green-600 border-b-2 border-green-600'
                : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            <CameraIcon className="inline mr-2" size={18} />
            Camera
          </button>
          <button
            onClick={() => setActiveTab('gallery')}
            className={`flex-1 py-3 font-medium transition-colors ${
              activeTab === 'gallery'
                ? 'text-green-600 border-b-2 border-green-600'
                : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            <ImageIcon className="inline mr-2" size={18} />
            Gallery
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-auto">
          {activeTab === 'camera' && !capturedImage && (
            <div className="relative flex-1 bg-black flex items-center justify-center">
              {cameraReady ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                </>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <Loader2 size={48} className="text-white animate-spin" />
                  <p className="text-white">Initializing camera...</p>
                </div>
              )}
              <Button
                onClick={capturePhoto}
                disabled={!cameraReady}
                className="absolute bottom-8 bg-green-600 hover:bg-green-700"
                size="lg"
              >
                <CameraIcon className="mr-2" />
                Capture
              </Button>
            </div>
          )}

          {activeTab === 'gallery' && !capturedImage && (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
              <ImageIcon size={64} className="text-gray-400" />
              <p className="text-gray-600 dark:text-gray-400 text-center">
                Select an image from your gallery
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                className="bg-green-600 hover:bg-green-700"
              >
                Choose Image
              </Button>
            </div>
          )}

          {capturedImage && (
            <div className="flex-1 flex flex-col">
              <div className="flex-1 bg-black flex items-center justify-center p-4 overflow-auto">
                <img src={capturedImage} alt="Captured" className="max-h-full max-w-full rounded" />
              </div>

              <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                {/* Upload Mode Selector */}
                <div className="mb-4 flex gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={uploadMode === 'status'}
                      onChange={() => setUploadMode('status')}
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Upload as Status</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={uploadMode === 'message'}
                      onChange={() => setUploadMode('message')}
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Send in Chat</span>
                  </label>
                </div>

                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={uploadMode === 'status' ? 'Add a caption to your status...' : 'Add a message...'}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white resize-none mb-4"
                  rows={2}
                />

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCapturedImage(null);
                      setCaption('');
                      setCameraReady(false);
                      setActiveTab('camera');
                    }}
                    className="flex-1"
                  >
                    <X className="mr-2" size={18} />
                    Retake
                  </Button>
                  <Button
                    onClick={uploadToFirebase}
                    disabled={uploading}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="mr-2 animate-spin" size={18} />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2" size={18} />
                        {uploadMode === 'status' ? 'Share Status' : 'Send'}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
