import React, { useState, useRef, useEffect } from 'react';
import { posts } from './data/posts';
import { MessageCircle, X, Send, MapPin } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import Markdown from 'react-markdown';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: 'user'|'model', text: string}[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const activePost = posts.find(p => p.id === activePostId);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isTyping]);

  const openChat = (postId: string) => {
    setActivePostId(postId);
    setChatOpen(true);
    const post = posts.find(p => p.id === postId);
    if (post) {
      setChatMessages([
        { role: 'model', text: `Sat Sri Akal! Main Punjab Area Expert Agent hoon. Aap "${post.title}" ke baare mein kya janna chahte hain? Rasta, itihas, ya kuch aur?` }
      ]);
    }
  };

  const closeChat = () => {
    setChatOpen(false);
    setActivePostId(null);
    setChatMessages([]);
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !activePost) return;

    const userMsg = inputMessage.trim();
    setInputMessage('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);

    try {
      const history = chatMessages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));
      
      const contents = [
        ...history,
        { role: 'user', parts: [{ text: userMsg }] }
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents as any,
        config: {
          systemInstruction: `Tum ek "Punjab Area Expert Agent" ho. Tumhara kaam logon ko Punjab ke shehron, pindon (villages), rasta dikhane, aur local jankari dene mein madad karna hai.
          
Local Detail: Tumhe Punjab ki geography, landmarks, famous jagah, aur raste ki poori samajh honi chahiye.
Language: Tum Hindi, Punjabi, aur English (Hinglish) mein baat kar sakte ho, lekin lehja hamesha respectful aur helpful hona chahiye.
Real-time Maps: Jab user kisi location ke baare mein pooche, to Google Maps ke link generate karne ki koshish karo (Example: https://www.google.com/maps/search/[Place+Name]).

Agar koi kisi address ya pind ke baare mein pooche, to use rasta aur wahan ki khasiyat batao.
Agar koi emergency ya hospital pooche, to turant nearest location suggest karo.
Hamesha confirm karo ki user ko specific kya jankari chahiye (jaise school, market, ya Mandi).

Current Context: The user is asking about the following post:
Title: ${activePost.title}
Context: ${activePost.context}
`,
        }
      });

      setChatMessages(prev => [...prev, { role: 'model', text: response.text || 'Sorry, I could not generate a response.' }]);
    } catch (error) {
      console.error('Error generating response:', error);
      setChatMessages(prev => [...prev, { role: 'model', text: 'Maaf karna, network error ki wajah se main jawab nahi de pa raha hoon.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="bg-black text-white h-screen w-full overflow-hidden flex flex-col relative max-w-md mx-auto shadow-2xl">
      {/* Sticky Header */}
      <header className="flex items-center p-4 border-b border-zinc-800 bg-black/80 backdrop-blur-md z-10 absolute top-0 w-full">
        <div className="w-8 h-8 rounded-full border-2 border-orange-500 flex items-center justify-center bg-zinc-900 text-orange-500 font-bold text-lg">
          B
        </div>
        <h2 className="ml-3 text-lg font-bold tracking-tight">Pulse Feed <span className="text-orange-500 text-sm font-normal ml-2">Punjab Edition</span></h2>
      </header>

      {/* Feed Wrapper */}
      <div className="flex-1 overflow-y-scroll snap-y snap-mandatory scrollbar-hide h-full">
        {posts.map((post) => (
          <div key={post.id} className="h-full w-full snap-start relative">
            {/* Post Image */}
            <div className="absolute inset-0 w-full h-full">
              <img 
                src={post.image} 
                alt={post.title} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              {/* Dark Gradient Overlay for readability */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/90"></div>
              
              {/* Watermark */}
              <div className="absolute top-20 right-4 opacity-50 text-2xl font-black text-white drop-shadow-lg">
                B
              </div>
            </div>

            {/* Content Box */}
            <div className="absolute bottom-0 left-0 w-full p-6 pb-8">
              <div className="flex items-center space-x-2 mb-2">
                <MapPin className="w-4 h-4 text-orange-500" />
                <span className="text-xs font-semibold uppercase tracking-wider text-orange-500">Punjab, India</span>
              </div>
              <h3 className="text-2xl font-bold mb-3 leading-tight drop-shadow-md">{post.title}</h3>
              <p className="text-sm text-zinc-200 mb-6 line-clamp-3 drop-shadow-md bg-black/40 p-3 rounded-xl backdrop-blur-sm border border-white/10">
                {post.summary}
              </p>
              
              {/* Chat Button */}
              <button 
                onClick={() => openChat(post.id)}
                className="bg-orange-600 hover:bg-orange-500 text-white border-none py-3 px-6 rounded-full font-semibold flex items-center space-x-2 transition-transform active:scale-95 shadow-lg shadow-orange-900/50"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Ask AI about this 🤖</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Chat Modal / Bottom Sheet */}
      {chatOpen && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-zinc-950 w-full h-[80vh] rounded-t-3xl border-t border-zinc-800 flex flex-col shadow-2xl animate-in slide-in-from-bottom-full duration-300">
            {/* Chat Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center">
                  <span className="text-xl">👳🏽‍♂️</span>
                </div>
                <div>
                  <h3 className="font-bold text-sm">Punjab Expert AI</h3>
                  <p className="text-xs text-zinc-400">Replying to {activePost?.title}</p>
                </div>
              </div>
              <button onClick={closeChat} className="p-2 bg-zinc-900 rounded-full hover:bg-zinc-800 transition-colors">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl ${
                    msg.role === 'user' 
                      ? 'bg-orange-600 text-white rounded-br-sm' 
                      : 'bg-zinc-800 text-zinc-100 rounded-bl-sm'
                  }`}>
                    {msg.role === 'model' ? (
                      <div className="prose prose-invert prose-sm max-w-none">
                        <Markdown>{msg.text}</Markdown>
                      </div>
                    ) : (
                      <p className="text-sm">{msg.text}</p>
                    )}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-zinc-800 text-zinc-100 p-4 rounded-2xl rounded-bl-sm flex space-x-2 items-center">
                    <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-950">
              <div className="flex items-center space-x-2 bg-zinc-900 rounded-full p-1 pr-2 border border-zinc-800 focus-within:border-orange-500/50 transition-colors">
                <input 
                  type="text" 
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Pucho rasta ya jankari..."
                  className="flex-1 bg-transparent border-none focus:ring-0 text-sm px-4 py-3 text-white placeholder-zinc-500 outline-none"
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || isTyping}
                  className="bg-orange-600 hover:bg-orange-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white p-2 rounded-full transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
