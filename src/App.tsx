import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Upload, Wand2, Download, Image as ImageIcon, Loader2, Type as TypeIcon, Undo2, Redo2, Crop as CropIcon, Plus, Trash2, Info, X } from 'lucide-react';
import html2canvas from 'html2canvas';
import { generateMemeCaptions } from './services/geminiService';
import ReactCrop, { type Crop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

const TEMPLATES = [
  { id: '1', url: 'https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?auto=format&fit=crop&q=80&w=800', name: 'Pug' },
  { id: '2', url: 'https://images.unsplash.com/photo-1533738363-b7f9aef128ce?auto=format&fit=crop&q=80&w=800', name: 'Cat with glasses' },
  { id: '3', url: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&q=80&w=800', name: 'Dog looking up' },
  { id: '4', url: 'https://images.unsplash.com/photo-1529778459826-3b10220678d2?auto=format&fit=crop&q=80&w=800', name: 'Surprised cat' },
];

export interface TextElement {
  id: string;
  text: string;
  color: string;
  fontSize: number;
  fontFamily: string;
  x: number;
  y: number;
}

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [image2, setImage2] = useState<string | null>(null);
  const [image2MimeType, setImage2MimeType] = useState<string>('image/jpeg');
  const [captions, setCaptions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  
  const [memeState, setMemeState] = useState({
    texts: [] as TextElement[],
    image1X: 50,
    image1Y: 50,
    image1Scale: 100,
    image2X: 50,
    image2Y: 50,
    image2Scale: 100,
  });

  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);

  const [past, setPast] = useState<typeof memeState[]>([]);
  const [future, setFuture] = useState<typeof memeState[]>([]);
  const dragStartState = useRef<typeof memeState | null>(null);
  
  const [draggingElement, setDraggingElement] = useState<string | null>(null);
  const dragStartPos = useRef({ x: 0, y: 0, startX: 0, startY: 0 });
  const latestMemeState = useRef(memeState);

  // Crop state
  const [cropTarget, setCropTarget] = useState<'image1' | 'image2' | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<any>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    latestMemeState.current = memeState;
  }, [memeState]);

  const memeRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileInput2Ref = useRef<HTMLInputElement>(null);

  const commitChange = (updates: Partial<typeof memeState>) => {
    if (!memeState) return;
    setPast([...past, memeState]);
    setFuture([]);
    setMemeState({ ...memeState, ...updates });
  };

  const commitTextChange = (updates: Partial<TextElement>) => {
    if (!selectedTextId || !memeState) return;
    const newTexts = memeState.texts.map(t => t.id === selectedTextId ? { ...t, ...updates } : t);
    commitChange({ texts: newTexts });
  };

  const handleAddText = () => {
    const newId = Math.random().toString(36).substr(2, 9);
    commitChange({
      texts: [
        ...memeState.texts,
        { id: newId, text: 'New Text', color: '#ffffff', fontSize: 48, fontFamily: 'Impact', x: 50, y: 50 }
      ]
    });
    setSelectedTextId(newId);
  };

  const handleDeleteText = (id: string) => {
    commitChange({
      texts: memeState.texts.filter(t => t.id !== id)
    });
    if (selectedTextId === id) {
      setSelectedTextId(null);
    }
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    if (!previous) return;
    const newPast = past.slice(0, past.length - 1);
    setPast(newPast);
    setFuture([memeState, ...future]);
    setMemeState(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    if (!next) return;
    const newFuture = future.slice(1);
    setPast([...past, memeState]);
    setFuture(newFuture);
    setMemeState(next);
  };

  const resetState = () => {
    setMemeState({
      texts: [],
      image1X: 50,
      image1Y: 50,
      image1Scale: 100,
      image2X: 50,
      image2Y: 50,
      image2Scale: 100,
    });
    setPast([]);
    setFuture([]);
    setSelectedTextId(null);
  };

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent, element: string) => {
    e.preventDefault();
    setDraggingElement(element);
    dragStartState.current = memeState;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    let startX = 50, startY = 50;
    if (element === 'image1') { startX = memeState.image1X; startY = memeState.image1Y; }
    else if (element === 'image2') { startX = memeState.image2X; startY = memeState.image2Y; }
    else if (element.startsWith('text-')) {
      const textId = element.replace('text-', '');
      const text = memeState.texts.find(t => t.id === textId);
      if (text) {
        startX = text.x;
        startY = text.y;
        setSelectedTextId(textId);
      }
    }

    dragStartPos.current = {
      x: clientX,
      y: clientY,
      startX,
      startY
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent | TouchEvent) => {
      if (!draggingElement || !memeRef.current) return;
      
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
      
      const dx = clientX - dragStartPos.current.x;
      const dy = clientY - dragStartPos.current.y;
      
      const rect = memeRef.current.getBoundingClientRect();
      
      const dxPct = (dx / rect.width) * 100;
      const dyPct = (dy / rect.height) * 100;
      
      const newX = dragStartPos.current.startX + dxPct;
      const newY = dragStartPos.current.startY + dyPct;

      setMemeState(prev => {
        if (!prev) return prev;
        if (draggingElement === 'image1') return { ...prev, image1X: newX, image1Y: newY };
        if (draggingElement === 'image2') return { ...prev, image2X: newX, image2Y: newY };
        if (draggingElement.startsWith('text-')) {
          const textId = draggingElement.replace('text-', '');
          return {
            ...prev,
            texts: prev.texts.map(t => t.id === textId ? { ...t, x: newX, y: newY } : t)
          };
        }
        return prev;
      });
    };

    const handleMouseUp = () => {
      if (draggingElement) {
        setDraggingElement(null);
        const currentMemeState = latestMemeState.current;
        if (dragStartState.current && currentMemeState && JSON.stringify(dragStartState.current) !== JSON.stringify(currentMemeState)) {
          setPast(p => [...p, dragStartState.current!]);
          setFuture([]);
        }
        dragStartState.current = null;
      }
    };

    if (draggingElement) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [draggingElement]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage(event.target?.result as string);
        setImageMimeType(file.type);
        setCaptions([]);
        resetState();
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImage2Upload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage2(event.target?.result as string);
        setImage2MimeType(file.type);
        commitChange({ image1Y: 25, image2Y: 75 });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTemplateSelect = async (url: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage(event.target?.result as string);
        setImageMimeType(blob.type);
        setCaptions([]);
        resetState();
      };
      reader.readAsDataURL(blob);
    } catch (error) {
      console.error('Error loading template:', error);
    }
  };

  const handleMagicCaption = async () => {
    if (!image) return;
    
    setIsLoading(true);
    try {
      const imagesPayload = [];
      imagesPayload.push({ base64: image.split(',')[1], mimeType: imageMimeType });
      if (image2) {
        imagesPayload.push({ base64: image2.split(',')[1], mimeType: image2MimeType });
      }
      
      const generatedCaptions = await generateMemeCaptions(imagesPayload);
      setCaptions(generatedCaptions);
      if (generatedCaptions.length > 0) {
        const newId = Math.random().toString(36).substr(2, 9);
        commitChange({
          texts: [
            ...memeState.texts,
            { id: newId, text: generatedCaptions[0], color: '#ffffff', fontSize: 48, fontFamily: 'Impact', x: 50, y: 90 }
          ]
        });
        setSelectedTextId(newId);
      }
    } catch (error) {
      console.error('Failed to generate captions:', error);
      alert('Failed to generate captions. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!memeRef.current) return;
    
    try {
      const canvas = await html2canvas(memeRef.current, {
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
      });
      
      const link = document.createElement('a');
      link.download = 'ai-meme.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Failed to download meme:', error);
    }
  };

  const closeCropModal = () => {
    setCropTarget(null);
    setCrop(undefined);
    setCompletedCrop(null);
  };

  const handleCropComplete = () => {
    if (!cropTarget) return;

    if (!completedCrop || completedCrop.width === 0 || completedCrop.height === 0 || !imgRef.current) {
      closeCropModal();
      return;
    }

    const canvas = document.createElement('canvas');
    const scaleX = imgRef.current.naturalWidth / imgRef.current.width;
    const scaleY = imgRef.current.naturalHeight / imgRef.current.height;
    
    canvas.width = completedCrop.width * scaleX;
    canvas.height = completedCrop.height * scaleY;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      closeCropModal();
      return;
    }

    ctx.drawImage(
      imgRef.current,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY
    );

    const base64Image = canvas.toDataURL('image/png');
    
    if (cropTarget === 'image1') {
      setImage(base64Image);
      setImageMimeType('image/png');
    } else {
      setImage2(base64Image);
      setImage2MimeType('image/png');
    }
    
    closeCropModal();
  };

  const safeMemeState = memeState || {
    texts: [],
    image1X: 50,
    image1Y: 50,
    image1Scale: 100,
    image2X: 50,
    image2Y: 50,
    image2Scale: 100,
  };

  const selectedText = safeMemeState.texts.find(t => t.id === selectedTextId);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Wand2 className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Dankly</h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowAbout(true)}
              className="text-zinc-400 hover:text-white transition-colors flex items-center gap-2 text-sm font-medium"
            >
              <Info className="w-5 h-5" />
              <span className="hidden sm:inline">About Us</span>
            </button>
            {image && (
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-full font-medium hover:bg-zinc-200 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Editor / Preview */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[500px] relative overflow-hidden">
              {!image ? (
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto">
                    <ImageIcon className="w-8 h-8 text-zinc-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium">No image selected</h3>
                    <p className="text-zinc-400 text-sm mt-1">Upload a photo or choose a template</p>
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-medium transition-colors inline-flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Image
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    className="hidden"
                  />
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center relative">
                  <div 
                    ref={memeRef} 
                    className="relative w-full aspect-[4/5] bg-black overflow-hidden rounded-lg shadow-2xl"
                    style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                  >
                    <img 
                      src={image} 
                      alt="Meme template 1" 
                      className="absolute cursor-move"
                      style={{
                        left: `${safeMemeState.image1X}%`,
                        top: `${safeMemeState.image1Y}%`,
                        transform: `translate(-50%, -50%) scale(${safeMemeState.image1Scale / 100})`,
                        width: '100%',
                        height: 'auto',
                        objectFit: 'contain'
                      }}
                      onMouseDown={(e) => handleMouseDown(e, 'image1')}
                      onTouchStart={(e) => handleMouseDown(e, 'image1')}
                      crossOrigin="anonymous"
                      draggable={false}
                    />
                    
                    {image2 && (
                      <img 
                        src={image2} 
                        alt="Meme template 2" 
                        className="absolute cursor-move"
                        style={{
                          left: `${safeMemeState.image2X}%`,
                          top: `${safeMemeState.image2Y}%`,
                          transform: `translate(-50%, -50%) scale(${safeMemeState.image2Scale / 100})`,
                          width: '100%',
                          height: 'auto',
                          objectFit: 'contain'
                        }}
                        onMouseDown={(e) => handleMouseDown(e, 'image2')}
                        onTouchStart={(e) => handleMouseDown(e, 'image2')}
                        crossOrigin="anonymous"
                        draggable={false}
                      />
                    )}
                    
                    {safeMemeState.texts.map(text => (
                      <div 
                        key={text.id}
                        className={`absolute px-4 py-2 text-center cursor-move ${selectedTextId === text.id ? 'ring-2 ring-indigo-500 border-dashed border-2 border-white/50' : ''}`}
                        style={{
                          left: `${text.x}%`,
                          top: `${text.y}%`,
                          transform: 'translate(-50%, -50%)',
                          maxWidth: '90%',
                          width: 'max-content',
                          zIndex: 10
                        }}
                        onMouseDown={(e) => handleMouseDown(e, `text-${text.id}`)}
                        onTouchStart={(e) => handleMouseDown(e, `text-${text.id}`)}
                      >
                        <h2 
                          className="font-black uppercase tracking-wide leading-tight break-words drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] [text-shadow:-2px_-2px_0_#000,2px_-2px_0_#000,-2px_2px_0_#000,2px_2px_0_#000]"
                          style={{ color: text.color, fontFamily: `${text.fontFamily}, sans-serif`, fontSize: `${text.fontSize}px` }}
                        >
                          {text.text}
                        </h2>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Editing Controls */}
            {image && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">Text Styling</h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleAddText}
                      className="px-3 py-1.5 bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30 rounded-md text-sm font-medium transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      Add Text
                    </button>
                    <div className="w-px h-4 bg-zinc-700 mx-1"></div>
                    <button
                      onClick={undo}
                      disabled={past.length === 0}
                      className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-colors"
                      title="Undo"
                    >
                      <Undo2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={redo}
                      disabled={future.length === 0}
                      className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-colors"
                      title="Redo"
                    >
                      <Redo2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                {selectedText ? (
                  <>
                    <div className="mb-4 flex gap-2">
                      <input
                        type="text"
                        value={selectedText.text}
                        onFocus={() => { dragStartState.current = safeMemeState; }}
                        onChange={(e) => commitTextChange({ text: e.target.value })}
                        onBlur={() => {
                          if (dragStartState.current && JSON.stringify(dragStartState.current) !== JSON.stringify(safeMemeState)) {
                            setPast([...past, dragStartState.current]);
                            setFuture([]);
                          }
                          dragStartState.current = null;
                        }}
                        placeholder="Type a custom caption..."
                        className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                      />
                      <button
                        onClick={() => handleDeleteText(selectedText.id)}
                        className="p-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl transition-colors"
                        title="Delete Text"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-4">
                      <div className="flex items-center gap-2 bg-zinc-950 px-3 py-1.5 rounded-lg border border-zinc-800">
                        <select
                          value={selectedText.fontFamily}
                          onChange={(e) => commitTextChange({ fontFamily: e.target.value })}
                          className="bg-transparent text-sm font-medium text-zinc-300 focus:outline-none cursor-pointer"
                        >
                          <option value="Impact">Impact</option>
                          <option value="Arial">Arial</option>
                          <option value="Comic Sans MS">Comic Sans</option>
                          <option value="Times New Roman">Times New Roman</option>
                          <option value="Courier New">Courier New</option>
                          <option value="Verdana">Verdana</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
                        <input
                          type="color"
                          value={selectedText.color}
                          onChange={(e) => commitTextChange({ color: e.target.value })}
                          className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
                          title="Choose text color"
                        />
                      </div>

                      <div className="flex items-center gap-3 bg-zinc-950 px-4 py-2 rounded-lg border border-zinc-800">
                        <span className="text-sm font-medium text-zinc-400">Size</span>
                        <input 
                          type="range" 
                          min="16" 
                          max="120" 
                          value={selectedText.fontSize} 
                          onMouseDown={() => { dragStartState.current = safeMemeState; }}
                          onChange={(e) => {
                            const newTexts = safeMemeState.texts.map(t => t.id === selectedText.id ? { ...t, fontSize: Number(e.target.value) } : t);
                            setMemeState({ ...safeMemeState, texts: newTexts });
                          }}
                          onMouseUp={() => {
                            if (dragStartState.current && JSON.stringify(dragStartState.current) !== JSON.stringify(safeMemeState)) {
                              setPast([...past, dragStartState.current]);
                              setFuture([]);
                            }
                            dragStartState.current = null;
                          }}
                          onTouchStart={() => { dragStartState.current = safeMemeState; }}
                          onTouchEnd={() => {
                            if (dragStartState.current && JSON.stringify(dragStartState.current) !== JSON.stringify(safeMemeState)) {
                              setPast([...past, dragStartState.current]);
                              setFuture([]);
                            }
                            dragStartState.current = null;
                          }}
                          className="w-24 accent-indigo-500"
                        />
                        <span className="text-xs text-zinc-500 w-6 text-right">{selectedText.fontSize}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-6 text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-xl">
                    Select a text element to edit or click "Add Text"
                  </div>
                )}

                <div className="mt-6">
                  <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider mb-4">Image Adjustments</h3>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 bg-zinc-950 px-4 py-2 rounded-lg border border-zinc-800">
                      <span className="text-sm font-medium text-zinc-400 w-20">Scale 1</span>
                      <input 
                        type="range" 
                        min="10" 
                        max="300" 
                        value={safeMemeState.image1Scale} 
                        onMouseDown={() => { dragStartState.current = safeMemeState; }}
                        onChange={(e) => setMemeState({ ...safeMemeState, image1Scale: Number(e.target.value) })}
                        onMouseUp={() => {
                          if (dragStartState.current && dragStartState.current.image1Scale !== safeMemeState.image1Scale) {
                            setPast([...past, dragStartState.current]);
                            setFuture([]);
                          }
                          dragStartState.current = null;
                        }}
                        onTouchStart={() => { dragStartState.current = safeMemeState; }}
                        onTouchEnd={() => {
                          if (dragStartState.current && dragStartState.current.image1Scale !== safeMemeState.image1Scale) {
                            setPast([...past, dragStartState.current]);
                            setFuture([]);
                          }
                          dragStartState.current = null;
                        }}
                        className="flex-1 accent-indigo-500"
                      />
                      <span className="text-xs text-zinc-500 w-8 text-right">{safeMemeState.image1Scale}%</span>
                      <button
                        onClick={() => setCropTarget('image1')}
                        className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-md transition-colors"
                        title="Crop Image 1"
                      >
                        <CropIcon className="w-4 h-4" />
                      </button>
                    </div>
                    {image2 && (
                      <div className="flex items-center gap-3 bg-zinc-950 px-4 py-2 rounded-lg border border-zinc-800">
                        <span className="text-sm font-medium text-zinc-400 w-20">Scale 2</span>
                        <input 
                          type="range" 
                          min="10" 
                          max="300" 
                          value={safeMemeState.image2Scale} 
                          onMouseDown={() => { dragStartState.current = safeMemeState; }}
                          onChange={(e) => setMemeState({ ...safeMemeState, image2Scale: Number(e.target.value) })}
                          onMouseUp={() => {
                            if (dragStartState.current && dragStartState.current.image2Scale !== safeMemeState.image2Scale) {
                              setPast([...past, dragStartState.current]);
                              setFuture([]);
                            }
                            dragStartState.current = null;
                          }}
                          onTouchStart={() => { dragStartState.current = safeMemeState; }}
                          onTouchEnd={() => {
                            if (dragStartState.current && dragStartState.current.image2Scale !== safeMemeState.image2Scale) {
                              setPast([...past, dragStartState.current]);
                              setFuture([]);
                            }
                            dragStartState.current = null;
                          }}
                          className="flex-1 accent-indigo-500"
                        />
                        <span className="text-xs text-zinc-500 w-8 text-right">{safeMemeState.image2Scale}%</span>
                        <button
                          onClick={() => setCropTarget('image2')}
                          className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-md transition-colors"
                          title="Crop Image 2"
                        >
                          <CropIcon className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-6 flex items-center justify-end gap-2">
                    <button
                      onClick={() => fileInput2Ref.current?.click()}
                      className="px-4 py-2 text-sm font-medium text-indigo-400 hover:text-indigo-300 hover:bg-indigo-400/10 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <ImageIcon className="w-4 h-4" />
                      Add 2nd Image
                    </button>
                    <input
                      type="file"
                      ref={fileInput2Ref}
                      onChange={handleImage2Upload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      onClick={() => {
                        setImage(null);
                        setImage2(null);
                        setCaptions([]);
                        resetState();
                      }}
                      className="px-4 py-2 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-lg transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: AI & Templates */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Magic Caption Section */}
            <div className="bg-gradient-to-b from-indigo-900/20 to-zinc-900 border border-indigo-500/20 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-indigo-500/20 rounded-lg">
                    <Wand2 className="w-5 h-5 text-indigo-400" />
                  </div>
                  <h2 className="text-lg font-semibold">Magic Captions</h2>
                </div>
                
                <p className="text-zinc-400 text-sm mb-6">
                  Let AI analyze your image and generate hilarious, context-aware meme captions instantly.
                </p>

                <button
                  onClick={handleMagicCaption}
                  disabled={!image || isLoading}
                  className="w-full py-4 bg-white text-black hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-500 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] disabled:shadow-none"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Analyzing Image...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-5 h-5" />
                      Generate Captions
                    </>
                  )}
                </button>

                {/* Generated Captions List */}
                {captions.length > 0 && (
                  <div className="mt-6 space-y-3">
                    <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Select a caption</h3>
                    {captions.map((caption, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          const newId = Math.random().toString(36).substr(2, 9);
                          commitChange({
                            texts: [
                              ...safeMemeState.texts,
                              { id: newId, text: caption, color: '#ffffff', fontSize: 48, fontFamily: 'Impact', x: 50, y: 90 }
                            ]
                          });
                          setSelectedTextId(newId);
                        }}
                        className="w-full text-left p-4 rounded-xl border transition-all bg-zinc-950/50 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800/50"
                      >
                        <div className="flex items-start gap-3">
                          <TypeIcon className="w-4 h-4 mt-0.5 shrink-0 text-zinc-500" />
                          <span className="font-medium leading-snug">{caption}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Templates Section */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <h2 className="text-lg font-semibold mb-4">Trending Templates</h2>
              <div className="grid grid-cols-2 gap-3">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleTemplateSelect(template.url)}
                    className="group relative aspect-square rounded-xl overflow-hidden border border-zinc-800 hover:border-indigo-500 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-900"
                  >
                    <img 
                      src={template.url} 
                      alt={template.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      crossOrigin="anonymous"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                      <span className="text-xs font-medium text-white truncate">{template.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Crop Modal */}
      {cropTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-zinc-800">
            <div className="p-4 border-b border-zinc-800 flex justify-between items-center shrink-0">
              <h3 className="text-lg font-semibold">Crop Image</h3>
              <button onClick={closeCropModal} className="text-zinc-400 hover:text-white">✕</button>
            </div>
            <div className="p-4 sm:p-6 overflow-auto flex-1 flex justify-center bg-black/50 min-h-0">
              <ReactCrop crop={crop} onChange={c => setCrop(c)} onComplete={c => setCompletedCrop(c)}>
                <img 
                  ref={imgRef}
                  src={cropTarget === 'image1' ? (image || '') : (image2 || '')} 
                  alt="Crop target" 
                  className="max-h-[50vh] sm:max-h-[60vh] object-contain"
                  crossOrigin="anonymous"
                />
              </ReactCrop>
            </div>
            <div className="p-4 border-t border-zinc-800 flex justify-end gap-3 shrink-0">
              <button 
                onClick={closeCropModal}
                className="px-4 py-2 rounded-lg font-medium hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleCropComplete}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-medium transition-colors"
              >
                Save Crop
              </button>
            </div>
          </div>
        </div>
      )}

      {/* About Us Modal */}
      {showAbout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-md w-full shadow-2xl relative">
            <button 
              onClick={() => setShowAbout(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Info className="w-6 h-6 text-indigo-400" />
              About Us
            </h2>
            <div className="space-y-4 text-zinc-300">
              <p>
                Dankly is an AI-powered meme generator designed to make creating hilarious content as easy as possible.
              </p>
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-3">Developer Details</h3>
                <div className="space-y-2">
                  <p><strong className="text-white">Name:</strong> Insath Raif</p>
                  <p><strong className="text-white">Role:</strong> Software Engineering Student</p>
                  <p><strong className="text-white">Email:</strong> <a href="mailto:insathraif004@gmail.com" className="text-indigo-400 hover:text-indigo-300 transition-colors">insathraif004@gmail.com</a></p>
                </div>
              </div>
              <p className="text-sm text-zinc-400">
                Have any feedback, suggestions, or bug reports? Please send them to the email above!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
