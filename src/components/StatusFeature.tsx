import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  addDoc, 
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { useAuth } from '@/hooks/useAuth';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Camera, Plus, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

interface StatusItem {
  id: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  image: string;
  text?: string;
  timestamp: Timestamp;
}

export function StatusFeature() {
  const { user } = useAuth();
  const [statuses, setStatuses] = useState<StatusItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Fetch statuses from the last 24 hours
    const yesterday = new Date();
    yesterday.setHours(yesterday.getHours() - 24);

    const q = query(
      collection(db, 'status'),
      where('timestamp', '>=', Timestamp.fromDate(yesterday))
      // Removed orderBy to avoid Firestore index requirement error
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const statusList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as StatusItem[];
      
      // Sort manually in memory
      statusList.sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis());
      
      setStatuses(statusList);
    });

    return () => unsubscribe();
  }, [user]);

  const handleUploadStatus = async () => {
    if (!user) return;
    
    // For MVP, we use a random image since we don't have Storage setup yet
    const randomImages = [
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb',
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05',
      'https://images.unsplash.com/photo-1441974231531-c6227db76b6e',
    ];
    const image = randomImages[Math.floor(Math.random() * randomImages.length)];

    try {
      setLoading(true);
      await addDoc(collection(db, 'status'), {
        userId: user.uid,
        userName: user.displayName || user.email,
        userPhoto: user.photoURL,
        image,
        text: 'My new status!',
        timestamp: serverTimestamp()
      });
      toast.success('Status updated!');
      setOpen(false);
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Status">
          <Camera className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Status Updates</DialogTitle>
          <DialogDescription>
            Share and view recent status updates from your contacts.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 border-2 border-primary p-0.5">
                <AvatarImage src={user?.photoURL || undefined} />
                <AvatarFallback>{user?.displayName?.[0]}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">My Status</p>
                <p className="text-xs text-muted-foreground">Tap to add status update</p>
              </div>
            </div>
            <Button size="icon" variant="outline" onClick={handleUploadStatus} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </Button>
          </div>
          
          <div className="border-t pt-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">Recent Updates</p>
            <ScrollArea className="h-[300px]">
              {statuses.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-10">No status updates yet</p>
              ) : (
                <div className="space-y-4">
                  {statuses.map((s) => (
                    <div key={s.id} className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar className="h-12 w-12 border-2 border-[#00a884] p-0.5">
                          <AvatarImage src={s.userPhoto} />
                          <AvatarFallback>{s.userName[0]}</AvatarFallback>
                        </Avatar>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm">{s.userName}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {s.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <div 
                        className="w-10 h-10 rounded bg-cover bg-center" 
                        style={{ backgroundImage: `url(${s.image})` }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}