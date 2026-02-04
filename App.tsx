
import React, { useState, useRef, useEffect } from 'react';
import { Recipe, Ingredient, ViewState, ChatMessage } from './types';
import { 
  generateRecipeFromText, 
  analyzeIngredientsFromImage, 
  searchOnlineRecipes,
  chatWithAssistant 
} from './services/geminiService';
import LoadingScreen from './components/LoadingScreen';
import VoicePlayer from './components/VoicePlayer';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('dashboard');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [dietPref, setDietPref] = useState('Tiada keutamaan');
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem('dapur-ai-recipes');
    if (saved) setSavedRecipes(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('dapur-ai-recipes', JSON.stringify(savedRecipes));
  }, [savedRecipes]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const addIngredient = (name: string) => {
    if (!name.trim()) return;
    const newIng = { id: Math.random().toString(36).substr(2, 9), name: name.trim() };
    setIngredients([...ingredients, newIng]);
    setInputValue('');
  };

  const removeIngredient = (id: string) => {
    setIngredients(ingredients.filter(ing => ing.id !== id));
  };

  const handleGenerate = async () => {
    if (ingredients.length === 0) return;
    setView('loading');
    try {
      const ingNames = ingredients.map(i => i.name);
      const generatedRecipe = await generateRecipeFromText(ingNames, dietPref);
      const sources = await searchOnlineRecipes(generatedRecipe.title);
      generatedRecipe.sources = sources;
      setRecipe(generatedRecipe);
      setView('recipe-detail');
    } catch (err) {
      console.error(err);
      setView('error');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsAnalyzingImage(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      try {
        const detected = await analyzeIngredientsFromImage(base64);
        const newIngs = detected.map(name => ({ id: Math.random().toString(36).substr(2, 9), name }));
        setIngredients(prev => [...prev, ...newIngs]);
      } catch (err) {
        alert("Gagal menganalisis gambar.");
      } finally {
        setIsAnalyzingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleSaveRecipe = (r: Recipe) => {
    const isSaved = savedRecipes.find(sr => sr.title === r.title);
    if (isSaved) {
      setSavedRecipes(savedRecipes.filter(sr => sr.title !== r.title));
    } else {
      setSavedRecipes([...savedRecipes, { ...r, dateSaved: Date.now() }]);
    }
  };

  const handleChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsChatLoading(true);
    try {
      const modelHistory = chatHistory.map(h => ({ role: h.role, parts: [{ text: h.text }] }));
      const response = await chatWithAssistant(modelHistory, userMsg);
      setChatHistory(prev => [...prev, { role: 'model', text: response || 'Maaf, saya tidak dapat menjawab sekarang.' }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'model', text: 'Ralat menyambung ke Chef AI.' }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const NavItem = ({ icon, label, target }: { icon: string, label: string, target: ViewState }) => (
    <button 
      onClick={() => setView(target)}
      className={`flex flex-col items-center justify-center py-2 flex-1 transition-all ${
        view === target ? 'text-orange-500 scale-110' : 'text-gray-400 hover:text-gray-600'
      }`}
    >
      <i className={`fas ${icon} text-xl mb-1`}></i>
      <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
    </button>
  );

  return (
    <div className="bg-[#fdfcf6] min-h-screen pb-24 font-['Quicksand']">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Dapur<span className="text-orange-500">AI</span></h1>
        {view === 'recipe-detail' && (
          // Use a block statement to call multiple state setters to avoid truthiness errors with void returns
          <button onClick={() => { setRecipe(null); setView('dashboard'); }} className="text-gray-500 p-2">
            <i className="fas fa-times text-xl"></i>
          </button>
        )}
      </header>

      <main className="max-w-4xl mx-auto p-4 pt-6">
        
        {view === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-gradient-to-br from-orange-400 to-orange-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-orange-200">
              <h2 className="text-3xl font-bold mb-2">Selamat Datang!</h2>
              <p className="opacity-90 mb-6">Sedia untuk cipta masakan ajaib hari ini?</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/20 p-4 rounded-3xl backdrop-blur-sm border border-white/10">
                  <div className="text-2xl font-bold">{savedRecipes.length}</div>
                  <div className="text-sm opacity-80">Resipi Disimpan</div>
                </div>
                <div className="bg-white/20 p-4 rounded-3xl backdrop-blur-sm border border-white/10">
                  <div className="text-2xl font-bold">Chef AI</div>
                  <div className="text-sm opacity-80">Sentiasa Sedia</div>
                </div>
              </div>
            </div>

            <section>
              <h3 className="text-xl font-bold text-gray-800 mb-4 px-2">Akses Pantas</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button 
                  onClick={() => setView('generator')}
                  className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-6 hover:shadow-lg transition-all text-left"
                >
                  <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center text-orange-500 text-2xl">
                    <i className="fas fa-magic"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900">Jana Resipi</h4>
                    <p className="text-gray-500 text-sm">Guna bahan yang anda ada</p>
                  </div>
                </button>
                <button 
                  onClick={() => setView('assistant')}
                  className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 flex items-center gap-6 hover:shadow-lg transition-all text-left"
                >
                  <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-500 text-2xl">
                    <i className="fas fa-comment-dots"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900">Tanya AI</h4>
                    <p className="text-gray-500 text-sm">Bantuan dapur masa nyata</p>
                  </div>
                </button>
              </div>
            </section>
          </div>
        )}

        {view === 'generator' && (
          <div className="bg-white rounded-[2.5rem] shadow-xl p-8 border border-gray-50 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Peti Sejuk Pintar</h2>
            <div className="space-y-6">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addIngredient(inputValue)}
                  placeholder="cth: Ayam, Halia, Serai..."
                  className="flex-1 px-5 py-4 rounded-2xl border border-gray-100 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all text-lg"
                />
                <button
                  onClick={() => addIngredient(inputValue)}
                  className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-lg shadow-orange-100"
                >
                  Tambah
                </button>
              </div>

              <div className="flex flex-wrap gap-2 min-h-[50px] bg-gray-50 p-4 rounded-2xl border border-dashed border-gray-200">
                {ingredients.map(ing => (
                  <span key={ing.id} className="bg-white text-gray-700 px-4 py-2 rounded-xl flex items-center gap-2 border border-gray-100 shadow-sm animate-in zoom-in duration-200">
                    {ing.name}
                    <button onClick={() => removeIngredient(ing.id)} className="text-gray-300 hover:text-red-500">
                      <i className="fas fa-times-circle"></i>
                    </button>
                  </span>
                ))}
                {ingredients.length === 0 && <p className="text-gray-400 italic text-sm">Sila masukkan bahan anda...</p>}
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isAnalyzingImage}
                className="w-full flex items-center justify-center gap-3 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-6 py-5 rounded-2xl border border-emerald-100 transition-all font-bold"
              >
                {isAnalyzingImage ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-camera"></i>}
                Imbas Bahan dari Foto
              </button>
              <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />

              <div className="pt-4">
                <h3 className="font-bold text-gray-700 mb-3">Keutamaan Diet</h3>
                <div className="flex flex-wrap gap-2">
                  {['Tiada keutamaan', 'Rendah Karbo', 'Vegetarian', 'Sihat'].map(opt => (
                    <button
                      key={opt}
                      onClick={() => setDietPref(opt)}
                      className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                        dietPref === opt ? 'bg-orange-500 text-white shadow-md' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleGenerate}
                disabled={ingredients.length === 0}
                className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:from-gray-300 disabled:to-gray-400 text-white py-5 rounded-[2rem] text-xl font-bold shadow-xl shadow-orange-100 mt-4 transition-all"
              >
                Jana Resipi Ajaib
              </button>
            </div>
          </div>
        )}

        {view === 'saved' && (
          <div className="animate-in fade-in duration-500">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 px-2">Buku Resipi Saya</h2>
            {savedRecipes.length === 0 ? (
              <div className="bg-white p-12 rounded-[2.5rem] text-center border border-gray-100">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300 text-3xl">
                  <i className="fas fa-book-open"></i>
                </div>
                <h3 className="font-bold text-gray-600 mb-2">Tiada resipi disimpan</h3>
                <p className="text-gray-400 text-sm">Mulakan dengan menjana resipi baharu!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {savedRecipes.map((r, i) => (
                  <div key={i} className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl transition-all group">
                    <div className="bg-orange-50 p-6 flex justify-between items-start">
                      <div>
                        <span className="bg-orange-200 text-orange-800 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md mb-2 inline-block">
                          {r.difficulty}
                        </span>
                        <h4 className="text-xl font-bold text-gray-900 group-hover:text-orange-500 transition-colors">{r.title}</h4>
                      </div>
                      <button onClick={() => toggleSaveRecipe(r)} className="text-orange-500 text-xl">
                        <i className="fas fa-heart"></i>
                      </button>
                    </div>
                    <div className="p-6">
                      <p className="text-gray-500 text-sm line-clamp-2 mb-4">{r.description}</p>
                      <button 
                        onClick={() => { setRecipe(r); setView('recipe-detail'); }}
                        className="w-full py-3 bg-gray-900 text-white font-bold rounded-2xl hover:bg-orange-500 transition-all"
                      >
                        Lihat Penuh
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'assistant' && (
          <div className="flex flex-col h-[70vh] bg-white rounded-[2.5rem] shadow-xl overflow-hidden border border-gray-100 animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-blue-500 p-6 text-white flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                <i className="fas fa-robot text-xl"></i>
              </div>
              <div>
                <h3 className="font-bold">Chef AI Assistant</h3>
                <p className="text-xs opacity-80">Online | Sedia Membantu</p>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/30">
              {chatHistory.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <p className="text-sm">"Macam mana nak buat nasi lemak sedap?"</p>
                  <p className="text-xs mt-2">Cuba tanya apa-apa soalan masakan!</p>
                </div>
              )}
              {chatHistory.map((chat, i) => (
                <div key={i} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-5 py-3 rounded-[1.5rem] shadow-sm ${
                    chat.role === 'user' 
                      ? 'bg-orange-500 text-white rounded-tr-none' 
                      : 'bg-white text-gray-800 rounded-tl-none border border-gray-100'
                  }`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{chat.text}</p>
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-white border border-gray-100 px-5 py-3 rounded-[1.5rem] rounded-tl-none">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-200 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-200 rounded-full animate-bounce delay-75"></div>
                      <div className="w-2 h-2 bg-gray-200 rounded-full animate-bounce delay-150"></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 bg-white border-t border-gray-100 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                placeholder="Tanya Chef AI..."
                className="flex-1 bg-gray-50 px-5 py-3 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
              <button 
                onClick={handleChat}
                disabled={isChatLoading || !chatInput.trim()}
                className="bg-blue-500 text-white w-12 h-12 rounded-2xl flex items-center justify-center hover:bg-blue-600 disabled:opacity-50"
              >
                <i className="fas fa-paper-plane"></i>
              </button>
            </div>
          </div>
        )}

        {view === 'loading' && <LoadingScreen />}

        {view === 'recipe-detail' && recipe && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden border border-gray-100">
              <div className="bg-gradient-to-r from-orange-400 to-orange-600 p-8 text-white relative">
                <div className="absolute top-4 right-4 flex gap-2">
                  <button onClick={() => toggleSaveRecipe(recipe)} className="bg-white/20 backdrop-blur-md p-3 rounded-2xl hover:bg-white/30 transition-all">
                    <i className={`${savedRecipes.some(sr => sr.title === recipe.title) ? 'fas' : 'far'} fa-heart`}></i>
                  </button>
                </div>
                <h2 className="text-3xl font-bold mb-2 pr-12">{recipe.title}</h2>
                <p className="opacity-90 leading-relaxed text-lg max-w-2xl">{recipe.description}</p>
                
                <div className="flex flex-wrap gap-4 mt-6">
                  <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-xl border border-white/10">
                    <i className="far fa-clock"></i>
                    <span>Prep: {recipe.prepTime}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-xl border border-white/10">
                    <i className="fas fa-fire"></i>
                    <span>Masak: {recipe.cookTime}</span>
                  </div>
                </div>
              </div>

              <div className="p-8 md:p-10 grid md:grid-cols-12 gap-10">
                <div className="md:col-span-5">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-gray-800">Bahan-bahan</h3>
                    <VoicePlayer text={`Berikut adalah bahan-bahannya: ${recipe.ingredients.join(', ')}`} label="Audio" />
                  </div>
                  <ul className="space-y-3">
                    {recipe.ingredients.map((ing, idx) => (
                      <li key={idx} className="flex items-start gap-4 text-gray-700 bg-gray-50/50 p-4 rounded-2xl border border-transparent hover:border-orange-100 transition-all">
                        <span className="w-2 h-2 bg-orange-400 rounded-full mt-2 shrink-0"></span>
                        {ing}
                      </li>
                    ))}
                  </ul>

                  {recipe.nutrients && (
                    <div className="mt-8 bg-emerald-50 p-6 rounded-[2rem] border border-emerald-100">
                      <h4 className="text-emerald-800 font-bold mb-4 text-sm uppercase tracking-widest">Maklumat Nutrisi</h4>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.entries(recipe.nutrients).map(([key, val]) => (
                          <div key={key} className="bg-white p-3 rounded-xl text-center shadow-sm">
                            <div className="text-[10px] text-gray-400 uppercase font-black">{key}</div>
                            <div className="font-bold text-emerald-700">{val}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="md:col-span-7">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-gray-800">Cara Memasak</h3>
                    <VoicePlayer text={`Langkah-langkahnya adalah: ${recipe.instructions.join('. ')}`} label="Semua" />
                  </div>
                  <div className="space-y-6">
                    {recipe.instructions.map((step, idx) => (
                      <div key={idx} className="relative pl-12">
                        <div className="absolute left-0 top-0 w-8 h-8 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center font-bold text-sm">
                          {idx + 1}
                        </div>
                        <p className="text-gray-700 leading-relaxed mb-3">{step}</p>
                        <VoicePlayer text={step} label={`Audio ${idx + 1}`} />
                      </div>
                    ))}
                  </div>

                  {recipe.sources && recipe.sources.length > 0 && (
                    <div className="mt-12 pt-8 border-t border-gray-100">
                      <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <i className="fas fa-search-location text-blue-500"></i>
                        Sumber Rujukan Web
                      </h4>
                      <div className="space-y-2">
                        {recipe.sources.map((source, idx) => (
                          <a 
                            key={idx} 
                            href={source.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="block text-sm bg-blue-50 text-blue-700 hover:bg-blue-100 px-5 py-3 rounded-2xl transition-all border border-blue-100 truncate"
                          >
                            <i className="fas fa-external-link-alt mr-2 text-[10px]"></i>
                            {source.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'error' && (
          <div className="text-center p-12 bg-white rounded-[2.5rem] shadow-xl border border-gray-100">
            <i className="fas fa-heart-broken text-5xl text-red-400 mb-4"></i>
            <h2 className="text-2xl font-bold mb-2">Ops! Ada Ralat</h2>
            <p className="text-gray-400 mb-8">Chef AI sedang rehat atau sambungan terputus.</p>
            <button onClick={() => setView('dashboard')} className="bg-orange-500 text-white px-10 py-4 rounded-2xl font-bold shadow-lg shadow-orange-100">
              Cuba Lagi
            </button>
          </div>
        )}
      </main>

      {/* Modern Bottom Navigation */}
      <nav className="fixed bottom-6 left-6 right-6 z-50">
        <div className="max-w-md mx-auto bg-white/90 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-white/20 px-4 py-2 flex justify-around items-center">
          <NavItem icon="fa-th-large" label="Utama" target="dashboard" />
          <NavItem icon="fa-magic" label="Cari" target="generator" />
          <NavItem icon="fa-heart" label="Simpan" target="saved" />
          <NavItem icon="fa-robot" label="AI" target="assistant" />
        </div>
      </nav>
    </div>
  );
};

export default App;
