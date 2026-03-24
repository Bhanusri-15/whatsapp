import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  Phone,
  Video,
  Search,
  MoreVertical,
  ArrowLeft,
  Send,
  Plus,
  Smile,
  Mic,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface Message {
  id: string;
  senderId: 'user' | 'meta-ai';
  text: string;
  createdAt: Date;
}

// Enhanced AI response generator based on keywords
const generateAIResponse = (userMessage: string): string => {
  const message = userMessage.toLowerCase();

  // Greeting responses
  if (message.match(/^(hey|hi|hello|greetings|sup|yo)/)) {
    return "Hey! 👋 How's it going? What can I help you with?";
  }

  // Farewell responses
  if (message.match(/(bye|goodbye|see you|farewell|take care)/)) {
    return 'Goodbye! Feel free to reach out anytime. Take care! 👋';
  }

  // Help request
  if (message.match(/(help|assist|support|problem|issue|error)/)) {
    return 'Sure, I\'d be happy to help! Can you tell me more about what you need?';
  }

  // Time/Date questions
  if (message.match(/(time|date|what time|what day|schedule)/)) {
    const now = new Date();
    return `It's currently ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} on ${now.toLocaleDateString()}`;
  }

  // Weather (mock)
  if (message.match(/(weather|temperature|rain|sunny|cloud)/)) {
    return 'I don\'t have real-time weather data, but you can check your weather app for current conditions! ☀️';
  }

  // Usage questions
  if (message.match(/(how .* use|feature|function|setting|tutorial)/)) {
    return 'I can explain features! What would you like to know more about? 📚';
  }

  // Thank you responses
  if (message.match(/(thank|thanks|thx|appreciate|grateful)/)) {
    return 'You\'re welcome! Always happy to help! 😊';
  }

  // Yes/No confirmations
  if (message.match(/^(yes|yeah|yep|yup|sure|ok|okay|definitely|absolutely)$/)) {
    return 'Great! Is there anything else I can help you with?';
  }

  if (message.match(/^(no|nope|nah|not really|don't think so)$/)) {
    return 'No problem! Feel free to ask if you think of something. 😊';
  }

  // Default responses (rotate through these)
  const defaultResponses = [
    'That sounds interesting! Tell me more about it.',
    'I see. What else can I help you with?',
    'Interesting point! How does that relate to your needs?',
    'Got it! Is there anything specific you\'d like assistance with?',
    'I appreciate you sharing that. What\'s your next step?',
    'That makes sense. Would you like some suggestions?',
    'Cool! Let me know if you need any help with that.',
    'I understand. What would you like to explore next?',
  ];

  return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
};

export default function MetaAIChat() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  // Load messages from session storage or use default
  const getInitialMessages = (): Message[] => {
    try {
      const stored = sessionStorage.getItem('metaAIChatMessages');
      if (stored) {
        return JSON.parse(stored).map((msg: any) => ({
          ...msg,
          createdAt: new Date(msg.createdAt),
        }));
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
    
    return [
      {
        id: '1',
        senderId: 'meta-ai',
        text: 'Hey! I\'m Meta AI. How can I help you today? Feel free to ask me anything! 🤖',
        createdAt: new Date(),
      },
    ];
  };

  const [messages, setMessages] = useState<Message[]>(getInitialMessages());
  const [messageText, setMessageText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Persist messages to session storage
  useEffect(() => {
    sessionStorage.setItem('metaAIChatMessages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !user) return;

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      senderId: 'user',
      text: messageText.trim(),
      createdAt: new Date(),
    };

    setMessages([...messages, userMessage]);
    const userInput = messageText;
    setMessageText('');
    setIsThinking(true);

    // Generate AI response based on user input
    const aiResponseText = generateAIResponse(userInput);
    
    // Variable delay based on response length (more realistic)
    const minDelay = 600;
    const maxDelay = 1500;
    const lengthFactor = Math.min(aiResponseText.length / 10, 500);
    const delay = minDelay + Math.random() * (maxDelay - minDelay) + lengthFactor;

    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        senderId: 'meta-ai',
        text: aiResponseText,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, aiResponse]);
      setIsThinking(false);
      inputRef.current?.focus();
    }, delay);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Chat Header */}
      <div className="h-16 border-b border-gray-200 dark:border-gray-700 px-4 flex items-center justify-between bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-3 flex-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/')}
            className="md:hidden"
          >
            <ArrowLeft size={20} />
          </Button>
          <Avatar>
            <AvatarImage src="https://api.dicebear.com/7.x/bottts/svg?seed=MetaAI" />
            <AvatarFallback>MA</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">Meta AI</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Always online</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost">
            <Phone size={20} className="text-gray-600 dark:text-gray-400" />
          </Button>
          <Button size="icon" variant="ghost">
            <Video size={20} className="text-gray-600 dark:text-gray-400" />
          </Button>
          <Button size="icon" variant="ghost">
            <Search size={20} className="text-gray-600 dark:text-gray-400" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost">
                <MoreVertical size={20} className="text-gray-600 dark:text-gray-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>👤 Bot info</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setMessages([]);
                  sessionStorage.removeItem('metaAIChatMessages');
                  toast.success('Chat cleared');
                }}
              >
                🗑️ Clear chat
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/')}>👁️ Close chat</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4 max-w-4xl mx-auto">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.senderId === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.senderId === 'user'
                    ? 'bg-green-500 text-white rounded-br-none'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-none'
                }`}
              >
                <p className="break-words">{message.text}</p>
                <p
                  className={`text-xs mt-1 ${
                    message.senderId === 'user'
                      ? 'text-green-100'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {formatTime(message.createdAt)}
                </p>
              </div>
            </div>
          ))}

          {isThinking && (
            <div className="flex justify-start">
              <div className="bg-gray-200 dark:bg-gray-700 px-4 py-3 rounded-lg rounded-bl-none">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-600 dark:bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
                  <span className="w-2 h-2 bg-gray-600 dark:bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                  <span className="w-2 h-2 bg-gray-600 dark:bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Message Input Area */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800">
        <form onSubmit={sendMessage} className="flex gap-2 items-end">
          <Button size="icon" variant="ghost" disabled>
            <Plus size={20} className="text-gray-400" />
          </Button>

          <Button size="icon" variant="ghost">
            <Smile size={20} className="text-gray-600 dark:text-gray-400" />
          </Button>

          <div className="flex-1">
            <Input
              ref={inputRef}
              type="text"
              placeholder="Aa"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(e as any);
                }
              }}
              autoFocus
              disabled={isThinking}
              className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
            />
          </div>

          <Button
            type="submit"
            disabled={isThinking || !messageText.trim()}
            size="icon"
            className="bg-green-600 hover:bg-green-700"
          >
            {isThinking ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : messageText.trim() ? (
              <Send size={20} />
            ) : (
              <Mic size={20} />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
