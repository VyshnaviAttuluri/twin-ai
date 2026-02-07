import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, ArrowRight, ArrowLeft, Wand2, Image as ImageIcon, 
  FileText, AlertCircle, Loader2, CheckCircle2, ShieldCheck, 
  Camera, Zap, Maximize2, Mic, RefreshCcw, Key, Scissors, Layout,
  MonitorCheck, Briefcase, Sparkles, Radio, ChevronRight, User as UserIcon,
  Monitor
} from 'lucide-react';
import { AppLayout } from '../../components/Layout';
import { MOCK_USER, BACKGROUNDS, createJob, updateJobStatus, updateUserIdentity } from '../../services/mockDb';
import { generateScriptEnhancement, generateVideo, generateMasterFace, isolateSubject } from '../../services/gemini';
import { validateFaceGeometry, FaceValidationError } from '../../services/faceValidation';
import { cleanupFile } from '../../services/utils';
import { TwinStatus, ImageSize } from '../../types';

type IdentityCreationState = 'UPLOAD' | 'SCANNING' | 'ISOLATING' | 'GENERATING' | 'REVIEW' | 'LOCKED' | 'ERROR';

const ERROR_MESSAGES: Record<FaceValidationError | string, string> = {
  'NO_FACE_DETECTED': 'Identity check failed: No face detected. Please ensure you are visible.',
  'MULTIPLE_FACES_DETECTED': 'Security breach: Multiple faces detected. Please upload a solo portrait.',
  'POOR_LIGHTING_OR_QUALITY': 'Quality check failed: Poor lighting detected. Try a brighter room.',
  'NOT_FRONT_FACING': 'Pose alignment failed: Please look directly at the lens.',
  'INITIALIZATION_ERROR': 'Neural Engine offline. Please refresh and retry.',
  'DETECTION_ERROR': 'A protocol error occurred during scanning. Please try again.',
  'API_FAILURE': 'Identity Development Paused: Quality Threshold Not Met. Please Try Again.'
};

const LOADING_MESSAGES = [
  'Inspecting Facial Geometry...',
  'Applying Cinematic Lighting...',
  'Developing High-Fidelity Identity Anchor...'
];

const ENV_OPTIONS = [
  {
    id: 'bg_executive',
    name: 'THE EXECUTIVE',
    vibe: 'Modern glass office, city view, blue/cool tones.',
    bestFor: 'Business updates, LinkedIn, Professionalism.',
    icon: Briefcase,
    imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800&q=80',
    aiPrompt: 'Modern Executive Office: Place the subject in a high-end corporate environment. A blurred city skyline must be visible through floor-to-ceiling glass windows in the background. Use cool blue and white tones with sleek modern furniture to create a professional atmosphere. The depth of field should focus strictly on the subject.'
  },
  {
    id: 'bg_creator',
    name: 'THE CREATOR',
    vibe: 'Warm wood, soft plants, cozy "home studio" feel.',
    bestFor: 'YouTube, Social Media, Personal Branding.',
    icon: Sparkles,
    imageUrl: 'https://images.unsplash.com/photo-1598425237654-4fc758e50a93?auto=format&fit=crop&q=80&w=800&q=80',
    aiPrompt: 'Creator Home Studio: Place the subject in a warm, inviting personal workspace. Background should feature soft warm lighting, natural wood textures, and neatly arranged indoor plants. Create a "home studio" aesthetic with shallow depth of field, emphasizing a personal and authentic brand connection.'
  },
  {
    id: 'bg_podcast',
    name: 'THE PODCAST',
    vibe: 'Darker room, moody lighting, visible microphone.',
    bestFor: 'Storytelling, Interviews, Deep-dives.',
    icon: Radio,
    imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&q=80&w=800&q=80',
    aiPrompt: 'Moody Podcast Room: Place the subject in a professional acoustic environment. Background should be darker with moody, focused lighting (rim lights) and a visible high-end microphone in the foreground/mid-ground. The atmosphere should feel intimate and serious, perfect for deep storytelling and interviews.'
  }
];

const CreateTwin: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [identityState, setIdentityState] = useState<IdentityCreationState>('UPLOAD');
  const [processing, setProcessing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  
  // Data State
  const [image, setImage] = useState<string | null>(null);
  const [isolatedImage, setIsolatedImage] = useState<string | null>(null);
  const [twinImage, setTwinImage] = useState<string | null>(null);
  
  const [selectedBgId, setSelectedBgId] = useState<string>('');
  const [script, setScript] = useState('');
  const [enhancing, setEnhancing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedSize, setSelectedSize] = useState<ImageSize>('2K');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: number | undefined;
    if (identityState === 'GENERATING' || identityState === 'ISOLATING') {
      interval = window.setInterval(() => {
        setLoadingTextIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [identityState]);

  useEffect(() => {
    return () => {
      if (image && image.startsWith('blob:')) cleanupFile(image);
      if (twinImage && twinImage.startsWith('blob:')) cleanupFile(twinImage);
      if (isolatedImage && isolatedImage.startsWith('blob:')) cleanupFile(isolatedImage);
    };
  }, [image, twinImage, isolatedImage]);

  const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setValidationError(null);
      setIdentityState('SCANNING');
      
      try {
        const dataUrl = await fileToDataUrl(file);
        const img = new Image();
        img.src = dataUrl;
        await new Promise((resolve) => { img.onload = resolve; });
        
        const result = await validateFaceGeometry(img);
        
        if (result.valid) {
          setImage(dataUrl);
          await handleBackgroundRemoval(dataUrl, file.type);
        } else {
          setIdentityState('UPLOAD');
          setValidationError(ERROR_MESSAGES[result.error || 'DETECTION_ERROR']);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      } catch (err) {
        console.error(err);
        setIdentityState('UPLOAD');
        setValidationError('System error during ingestion. Please try a different file.');
      }
    }
  };

  const handleBackgroundRemoval = async (sourceDataUrl: string, mimeType: string) => {
    setIdentityState('ISOLATING');
    try {
      const base64 = sourceDataUrl.split(',')[1];
      const isolated = await isolateSubject(base64, mimeType);
      setIsolatedImage(isolated);
      await handleRealIdentityGeneration(isolated, mimeType);
    } catch (err) {
      setIdentityState('ERROR');
      setValidationError("Failed to isolate subject from background.");
    }
  };

  const handleRealIdentityGeneration = async (isolatedDataUrl: string, mimeType: string) => {
    setIdentityState('GENERATING');
    setProgress(0);

    const progressInterval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 98) return prev;
        return prev + Math.random() * 2;
      });
    }, 300);

    try {
      const cleanBase64 = isolatedDataUrl.includes('base64,') ? isolatedDataUrl.split('base64,')[1] : isolatedDataUrl;
      const generatedTwin = await generateMasterFace(cleanBase64, mimeType, selectedSize);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      setTimeout(() => {
        setTwinImage(generatedTwin);
        setIdentityState('REVIEW');
      }, 500);
    } catch (err: any) {
      clearInterval(progressInterval);
      setIdentityState('ERROR');
      setValidationError(ERROR_MESSAGES['API_FAILURE']);
    }
  };

  const handleLockIdentity = async () => {
    if (!image || !twinImage) return;
    setIdentityState('LOCKED');
    await updateUserIdentity(MOCK_USER.id, image, twinImage);
    setTimeout(() => {
      setStep(2);
    }, 1200);
  };

  const handleEnhanceScript = async () => {
    if (!script) return;
    setEnhancing(true);
    const enhanced = await generateScriptEnhancement(script);
    setScript(enhanced);
    setEnhancing(false);
  };

  const handleGenerateVideo = async () => {
    if (!image || !script || !selectedBgId) return;
    setProcessing(true);
    
    const selectedEnv = ENV_OPTIONS.find(e => e.id === selectedBgId);

    const job = await createJob({
      name: `Production_${Date.now().toString().slice(-4)}`,
      sourceImageUrl: twinImage || image,
      backgroundId: selectedBgId,
      script: script
    });

    try {
        const videoUrl = await generateVideo(script, twinImage || image, selectedEnv?.aiPrompt);
        updateJobStatus(job.id, TwinStatus.COMPLETED, videoUrl);
    } catch (e) {
        updateJobStatus(job.id, TwinStatus.FAILED);
    }
    
    setTimeout(() => {
        setProcessing(false);
        navigate('/app');
    }, 1500);
  };

  const steps = [
    { num: 1, title: 'Identity Anchor', icon: ShieldCheck },
    { num: 2, title: 'Environment', icon: ImageIcon },
    { num: 3, title: 'Script Synthesis', icon: FileText },
    { num: 4, title: 'Production', icon: Wand2 },
  ];

  return (
    <AppLayout user={MOCK_USER}>
      <div className="max-w-6xl mx-auto">
        {/* Step Indicator */}
        <div className="mb-12 px-6">
          <div className="flex items-center justify-between relative max-w-4xl mx-auto">
            <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-gray-200 -z-10"></div>
            {steps.map((s) => (
              <div key={s.num} className="flex flex-col items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black transition-all duration-500 border-2 ${
                  step > s.num ? 'bg-maroon-900 border-maroon-900 text-white' : 
                  step === s.num ? 'bg-white border-maroon-900 text-maroon-900 shadow-2xl shadow-maroon-900/20 scale-110' : 
                  'bg-white border-gray-200 text-gray-300'
                }`}>
                  {step > s.num ? <CheckCircle2 size={24} /> : s.num}
                </div>
                <span className={`text-[9px] font-black uppercase tracking-[0.2em] mt-3 transition-colors ${step >= s.num ? 'text-maroon-900' : 'text-gray-300'}`}>
                  {s.title}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-black/5 border border-gray-100 overflow-hidden min-h-[750px] flex flex-col relative">
          
          {processing ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-16 animate-in fade-in zoom-in-95 duration-700">
              <div className="w-40 h-40 relative mb-10">
                <div className="absolute inset-0 rounded-full border-[8px] border-maroon-50 opacity-50"></div>
                <div className="absolute inset-0 rounded-full border-[8px] border-maroon-900 border-t-transparent animate-spin"></div>
                <div className="absolute inset-0 m-auto w-20 h-20 bg-maroon-50 rounded-full flex items-center justify-center">
                  <Wand2 className="text-maroon-900 animate-pulse" size={40} />
                </div>
              </div>
              <h3 className="text-4xl font-black text-gray-900 tracking-tight mb-4 italic uppercase">Neural Synthesis Active</h3>
              <p className="text-gray-500 max-w-md mx-auto text-lg leading-relaxed">Synthesizing cinematic frames for {ENV_OPTIONS.find(e => e.id === selectedBgId)?.name} environment.</p>
            </div>
          ) : (
             <>
                {step === 1 && (
                  <div className="flex-1 flex flex-col p-10 sm:p-16">
                    {(identityState === 'UPLOAD' || identityState === 'ERROR') && (
                      <div className="flex-1 flex flex-col items-center justify-center animate-in fade-in duration-500">
                        <div className="text-center mb-12 max-w-xl">
                          <h2 className="text-4xl font-black text-gray-900 tracking-tighter mb-4 uppercase">Initialize Identity Anchor</h2>
                          <p className="text-gray-500 text-lg">Upload your reference photo. Nano Banana Pro will isolate your identity and apply cinematic specifications automatically.</p>
                        </div>

                        {validationError && (
                          <div className="mb-10 w-full max-w-lg bg-red-50 border-2 border-red-200 p-6 rounded-[2rem] flex flex-col items-center text-center gap-4 animate-in slide-in-from-top-4 shadow-xl shadow-red-900/5">
                            <div className="bg-maroon-900 p-3 rounded-full shadow-lg">
                              <AlertCircle className="text-white" size={28} />
                            </div>
                            <div>
                                <h4 className="text-maroon-900 font-black uppercase tracking-widest text-xs mb-1">Production Alert</h4>
                                <p className="text-sm font-bold text-gray-900 leading-relaxed">{validationError}</p>
                            </div>
                            <button 
                                onClick={() => {
                                    setValidationError(null);
                                    setIdentityState('UPLOAD');
                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                }}
                                className="mt-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-maroon-900 border-b-2 border-maroon-900 pb-1 hover:opacity-70 transition-all"
                            >
                                <RefreshCcw size={12} /> Retry Protocol
                            </button>
                          </div>
                        )}

                        {identityState === 'UPLOAD' && !validationError && (
                          <div className="flex flex-col items-center w-full gap-8">
                            <div className="mb-6 flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Target Resolution:</span>
                                <div className="flex gap-2">
                                    {(['1K', '2K', '4K'] as ImageSize[]).map(size => (
                                        <button
                                            key={size}
                                            onClick={() => setSelectedSize(size)}
                                            className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${selectedSize === size ? 'bg-maroon-900 text-white shadow-lg' : 'bg-white text-gray-400 hover:text-gray-900'}`}
                                        >
                                            {size}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            <div 
                              onClick={() => fileInputRef.current?.click()}
                              className="w-full max-w-xl group relative cursor-pointer"
                            >
                              <div className="absolute -inset-2 bg-gradient-to-br from-maroon-600 to-maroon-900 rounded-[2rem] blur-xl opacity-0 group-hover:opacity-20 transition duration-1000"></div>
                              <div className="relative aspect-video bg-white border-2 border-dashed border-gray-200 rounded-[2rem] flex flex-col items-center justify-center p-12 transition-all hover:border-maroon-900 group-hover:bg-maroon-50/20 group-hover:scale-[1.01]">
                                <div className="w-24 h-24 bg-maroon-900 text-white rounded-3xl flex items-center justify-center mb-8 shadow-2xl shadow-maroon-900/30 group-hover:rotate-6 transition-transform">
                                  <Camera size={40} />
                                </div>
                                <h4 className="text-xl font-black text-gray-900 uppercase tracking-widest text-center">Select Reference Portrait</h4>
                                <p className="text-gray-400 text-sm mt-3 font-medium text-center">Background removal and cinematic optimization applied automatically</p>
                              </div>
                              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {identityState === 'SCANNING' && (
                      <div className="flex-1 flex flex-col items-center justify-center p-16 animate-in fade-in duration-1000">
                        <div className="relative w-80 h-80 mb-16">
                          <div className="absolute inset-0 rounded-full border border-maroon-100 animate-[ping_3s_linear_infinite]"></div>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <ShieldCheck className="text-maroon-900 animate-pulse" size={120} />
                          </div>
                        </div>
                        <h3 className="text-3xl font-black text-maroon-900 tracking-[0.15em] uppercase italic text-center">Face Validation</h3>
                      </div>
                    )}

                    {identityState === 'ISOLATING' && (
                      <div className="flex-1 flex flex-col items-center justify-center p-16 animate-in fade-in duration-1000">
                        <div className="relative w-80 h-80 mb-16">
                           <div className="absolute inset-0 rounded-[3rem] overflow-hidden border-4 border-maroon-900/10">
                              {image && <img src={image} className="w-full h-full object-cover opacity-30 grayscale" alt="Preview" />}
                           </div>
                           <div className="absolute inset-0 flex items-center justify-center">
                             <Scissors className="text-maroon-900 animate-bounce" size={80} />
                           </div>
                           <div className="absolute top-0 left-0 w-full h-[2px] bg-maroon-600 shadow-[0_0_15px_rgba(128,0,0,0.8)] animate-[gatekeeper_2s_ease-in-out_infinite]"></div>
                        </div>
                        <h3 className="text-3xl font-black text-maroon-900 tracking-[0.15em] uppercase italic text-center">Background Isolation</h3>
                        <p className="text-gray-400 mt-3 font-bold tracking-widest text-xs">REMOVING NON-IDENTITY ARTIFACTS...</p>
                      </div>
                    )}

                    {identityState === 'GENERATING' && (
                      <div className="flex-1 flex flex-col items-center justify-center p-16 max-w-3xl mx-auto w-full animate-in fade-in duration-500">
                        <div className="w-full text-center mb-12">
                          <div className="inline-flex items-center gap-3 px-5 py-2 bg-maroon-900 text-white rounded-full text-[10px] font-black tracking-[0.3em] uppercase mb-6">
                            <Zap size={14} className="fill-white" /> {selectedSize} Render Active
                          </div>
                          <h3 className="text-4xl font-black text-gray-900 tracking-tighter uppercase min-h-[1.2em]">{LOADING_MESSAGES[loadingTextIndex]}</h3>
                        </div>
                        
                        <div className="w-full h-4 bg-gray-50 rounded-full overflow-hidden shadow-inner p-0.5">
                          <div 
                            className="h-full bg-maroon-900 rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    {identityState === 'REVIEW' && (
                      <div className="flex-1 flex flex-col animate-in slide-in-from-bottom-12 duration-700">
                        <div className="flex items-end justify-between mb-10 border-b border-gray-100 pb-8 px-10">
                          <div>
                            <span className="text-maroon-900 text-[10px] font-black tracking-[0.4em] uppercase mb-2 block">Generation Complete</span>
                            <h2 className="text-4xl font-black text-gray-900 tracking-tighter uppercase">Review Digital Asset</h2>
                          </div>
                        </div>

                        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 px-10">
                          <div className="flex flex-col gap-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Original Reference</span>
                            <div className="relative aspect-square rounded-[2rem] overflow-hidden border border-gray-100 bg-gray-50 shadow-inner">
                                {image && <img src={image} className="w-full h-full object-cover" alt="Original Reference" />}
                            </div>
                          </div>
                          <div className="flex flex-col gap-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Isolated Subject</span>
                            <div className="relative aspect-square rounded-[2rem] overflow-hidden border border-gray-100 bg-gray-50 shadow-inner">
                                {isolatedImage && <img src={isolatedImage} className="w-full h-full object-cover" alt="Isolated Subject" />}
                                <div className="absolute top-4 right-4 bg-white/80 backdrop-blur p-2 rounded-lg text-[8px] font-black text-maroon-900 uppercase">Isolated</div>
                            </div>
                          </div>
                          <div className="flex flex-col gap-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-maroon-900">Master Identity Anchor ({selectedSize})</span>
                            <div className="relative aspect-square rounded-[2rem] overflow-hidden border-4 border-maroon-900 shadow-2xl bg-white">
                                {twinImage && <img src={twinImage} className="w-full h-full object-cover" alt="Master Identity Anchor" />}
                                <div className="absolute top-4 right-4 bg-maroon-900 text-white p-2 rounded-lg text-[8px] font-black uppercase shadow-lg">Cinematic Master</div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-12 flex flex-col items-center pb-10">
                          <button 
                            onClick={handleLockIdentity}
                            className="group relative px-16 py-6 bg-maroon-900 text-white rounded-[2rem] font-black tracking-[0.3em] uppercase text-sm shadow-2xl hover:bg-maroon-950 transition-all flex items-center gap-5"
                          >
                            <ShieldCheck size={24} />
                            Lock Master Identity
                          </button>
                        </div>
                      </div>
                    )}

                    {identityState === 'LOCKED' && (
                      <div className="flex-1 flex flex-col items-center justify-center p-20 animate-in zoom-in-110 duration-700 text-center">
                         <div className="w-32 h-32 bg-green-500 text-white rounded-[2.5rem] flex items-center justify-center mb-10 shadow-2xl">
                            <MonitorCheck size={64} />
                         </div>
                         <h3 className="text-5xl font-black text-gray-900 tracking-tighter uppercase italic mb-4">Identity Secured</h3>
                         <p className="text-gray-400 font-bold tracking-[0.2em] text-xs uppercase animate-pulse">Initializing Environment Matrix...</p>
                      </div>
                    )}
                  </div>
                )}

                {step === 2 && (
                  <div className="flex-1 p-10 sm:p-16 animate-in slide-in-from-right-12 duration-700 overflow-y-auto">
                    <div className="mb-14 text-left">
                      <h2 className="text-5xl font-black text-gray-900 tracking-tighter uppercase italic">Select Set Environment</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-16">
                      {ENV_OPTIONS.map((env) => {
                        const Icon = env.icon;
                        const isSelected = selectedBgId === env.id;
                        return (
                          <div 
                            key={env.id}
                            onClick={() => setSelectedBgId(env.id)}
                            className={`group relative flex flex-col rounded-[2.5rem] overflow-hidden cursor-pointer border-[10px] transition-all duration-500 ${isSelected ? 'border-maroon-900 shadow-2xl scale-[1.05] z-10' : 'border-white hover:border-gray-50 shadow-xl shadow-black/5'}`}
                          >
                            <div className="relative aspect-[4/5] overflow-hidden">
                              <img src={env.imageUrl} alt={env.name} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>
                              <div className="absolute bottom-8 left-8 right-8">
                                <div className="flex items-center gap-4 text-white">
                                  <div className={`p-3 rounded-2xl shadow-xl transition-all duration-500 ${isSelected ? 'bg-maroon-900 text-white scale-110' : 'bg-black/50 text-white'}`}>
                                    <Icon size={24} />
                                  </div>
                                  <h4 className="text-2xl font-black uppercase tracking-tight">{env.name}</h4>
                                </div>
                              </div>
                            </div>
                            <div className="p-10 bg-white flex flex-col flex-1 space-y-8">
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-red-300 mb-2 block">The Vibe</span>
                                <p className="text-sm font-bold text-gray-600 leading-relaxed italic">"{env.vibe}"</p>
                              </div>
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-red-300 mb-2 block">Best For...</span>
                                <p className="text-sm font-bold text-gray-600 leading-relaxed">{env.bestFor}</p>
                              </div>
                              
                              {isSelected && (
                                <div className="pt-6 border-t border-gray-100 flex items-center gap-3 text-maroon-900 animate-in fade-in slide-in-from-left-4">
                                  <div className="bg-maroon-50 p-1.5 rounded-full border border-maroon-100 shadow-sm"><CheckCircle2 size={16} /></div>
                                  <span className="text-[10px] font-black uppercase tracking-widest">Selected Environment</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Target Identity Preview Section - EXACTLY AS PER SCREENSHOT */}
                    <div className="pt-16 border-t border-gray-100 flex flex-col items-center text-center">
                        <div className="flex items-center gap-4 mb-8">
                             <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 shadow-inner">
                                <Monitor size={28} />
                             </div>
                             <div className="text-left">
                                <h4 className="text-lg font-black uppercase tracking-[0.1em] text-gray-900">Target Identity</h4>
                                <p className="text-xs font-bold text-gray-400">Identity Anchor Locked & Ready</p>
                             </div>
                        </div>
                        <div className="relative group">
                            <div className="absolute -inset-4 bg-maroon-900/5 rounded-[4rem] blur-2xl group-hover:bg-maroon-900/10 transition-all"></div>
                            <div className="relative w-64 aspect-square rounded-[3rem] overflow-hidden border-2 border-dashed border-gray-100 bg-white p-2 shadow-2xl shadow-black/5">
                                 {twinImage ? (
                                    <img src={twinImage} className="w-full h-full object-contain rounded-[2.5rem]" alt="Target Anchor" />
                                 ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-[2.5rem]">
                                        <UserIcon className="text-gray-200" size={64} />
                                    </div>
                                 )}
                            </div>
                        </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                    <div className="flex-1 max-w-4xl mx-auto w-full p-12 sm:p-20 animate-in slide-in-from-right-12 duration-700 flex flex-col items-center">
                        <div className="mb-14 text-center">
                            <h2 className="text-5xl font-black text-gray-900 tracking-tighter uppercase italic">Script Synthesis</h2>
                            <p className="text-gray-400 mt-2 font-bold tracking-widest text-xs uppercase">Define the narrative for your digital twin</p>
                        </div>
                        <div className="w-full relative max-w-2xl">
                            <div className="absolute -inset-1 bg-gradient-to-br from-maroon-100 to-transparent rounded-[3rem] blur-2xl -z-10"></div>
                            <textarea 
                                value={script}
                                onChange={(e) => setScript(e.target.value)}
                                className="w-full h-72 p-12 rounded-[3rem] border-2 border-gray-100 focus:border-maroon-900 outline-none transition-all resize-none text-2xl leading-relaxed font-bold placeholder:text-gray-100 shadow-2xl shadow-black/5"
                                placeholder="Paste or type your script here..."
                            />
                            <button 
                                onClick={handleEnhanceScript}
                                disabled={enhancing || !script}
                                className="absolute bottom-8 right-8 flex items-center gap-4 bg-gray-900 text-white px-8 py-5 rounded-[1.8rem] text-[10px] font-black tracking-[0.4em] uppercase shadow-2xl hover:bg-black hover:scale-105 transition-all disabled:opacity-50"
                            >
                                {enhancing ? <Loader2 className="animate-spin" size={20} /> : <Wand2 size={20} />}
                                AI Polish
                            </button>
                        </div>
                        <div className="mt-10 p-6 bg-maroon-50 rounded-2xl border border-maroon-100 flex items-center gap-4 max-w-lg">
                            <Zap className="text-maroon-900 shrink-0" size={24} />
                            <p className="text-xs font-bold text-maroon-900 leading-relaxed uppercase tracking-wider">
                                Your twin will speak this exact text in the <span className="underline">{ENV_OPTIONS.find(e => e.id === selectedBgId)?.name}</span> environment.
                            </p>
                        </div>
                    </div>
                )}

                <div className="mt-auto bg-white border-t border-gray-100 p-10 flex justify-between items-center px-16 shadow-[0_-20px_50px_rgba(0,0,0,0.02)]">
                    <button 
                        onClick={() => setStep(s => Math.max(1, s - 1))}
                        disabled={step === 1 || processing}
                        className="px-10 py-5 rounded-2xl font-black text-[10px] uppercase tracking-[0.4em] text-gray-400 hover:text-maroon-900 hover:bg-maroon-50 transition-all disabled:opacity-0 flex items-center gap-4"
                    >
                        <ArrowLeft size={20} /> Back
                    </button>
                    
                    {step === 2 && (
                        <button 
                            onClick={() => setStep(3)}
                            disabled={!selectedBgId}
                            className="group px-16 py-6 bg-maroon-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.4em] hover:bg-maroon-950 transition-all shadow-2xl flex items-center gap-5 disabled:opacity-50"
                        >
                            Continue to Scripting 
                            <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                    )}

                   {step === 3 && (
                    <button
                      onClick={handleGenerateVideo}
                      disabled={!script || processing}
                      className="group px-16 py-6 bg-maroon-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.4em] hover:bg-maroon-950 transition-all shadow-2xl flex items-center gap-5 disabled:opacity-50"
                    >
                      <Wand2 size={24} className="group-hover:rotate-12 transition-transform" /> 
                      Start Final Production
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </AppLayout>
    );
  };
  
  export default CreateTwin;