
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, ArrowRight, ArrowLeft, Wand2, Image as ImageIcon, 
  FileText, AlertCircle, Loader2, CheckCircle2, ShieldCheck, 
  Camera, Zap, RefreshCcw, Scissors, MonitorCheck, Briefcase, 
  Sparkles, Radio, ChevronRight, User as UserIcon, Monitor, Check
} from 'lucide-react';
import { AppLayout } from '../../components/Layout';
import { MOCK_USER, createJob, updateJobStatus, updateUserIdentity } from '../../services/mockDb';
import { generateScriptEnhancement, generateVideo, generateMasterFace, isolateSubject, generateScene } from '../../services/gemini';
import { validateFaceGeometry, FaceValidationError } from '../../services/faceValidation';
import { cleanupFile } from '../../services/utils';
import { TwinStatus } from '../../types';

type IdentityCreationState = 'UPLOAD' | 'SCANNING' | 'ISOLATING' | 'GENERATING' | 'REVIEW' | 'LOCKED' | 'ERROR';

const ERROR_MESSAGES: Record<FaceValidationError | string, string> = {
  'NO_FACE_DETECTED': 'Identity check failed: No face detected. Please ensure you are visible.',
  'MULTIPLE_FACES_DETECTED': 'Security breach: Multiple faces detected. Please upload a solo portrait.',
  'POOR_LIGHTING_OR_QUALITY': 'Quality check failed: Poor lighting detected. Try a brighter room.',
  'NOT_FRONT_FACING': 'Pose alignment failed: Please look directly at the lens.',
  'INITIALIZATION_ERROR': 'Neural Engine offline. Please refresh and retry.',
  'DETECTION_ERROR': 'A protocol error occurred during scanning. Please try again.',
  'API_FAILURE': 'Identity Development Paused: System busy. Please try again in a few seconds.'
};

const LOADING_MESSAGES = [
  'Locking Facial Geometry...',
  'Applying Studio Lighting...',
  'Synthesizing 8K Identity Anchor...',
  'Processing RAW Skin Textures...',
  'Finalizing Digital Twin Master...'
];

const ENV_OPTIONS = [
  {
    id: 'bg_executive',
    name: 'THE EXECUTIVE',
    vibe: 'Professional high-end office',
    aiPrompt: 'Background: dark brown textured curtain on the right side, softly lit white wall on the left side, background slightly out of focus with depth separation.',
    icon: Briefcase,
    imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'bg_creator',
    name: 'THE CREATOR',
    vibe: 'Warm and personal studio space',
    aiPrompt: 'Background: dark wooden shelves with soft warm accent lighting on the right, blurred studio equipment and indoor plants on the left, cinematic bokeh.',
    icon: Sparkles,
    imageUrl: 'https://images.unsplash.com/photo-1598425237654-4fc758e50a93?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'bg_podcast',
    name: 'THE PODCAST',
    vibe: 'Moody and intimate acoustic room',
    aiPrompt: 'Background: sound-diffusing acoustic foam panels in charcoal grey, neon sign softly glowing in the distance, focused spotlighting creating high contrast.',
    icon: Radio,
    imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&q=80&w=800'
  }
];

const CreateTwin: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [identityState, setIdentityState] = useState<IdentityCreationState>('UPLOAD');
  const [processing, setProcessing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  
  const [image, setImage] = useState<string | null>(null);
  const [isolatedImage, setIsolatedImage] = useState<string | null>(null);
  const [twinImage, setTwinImage] = useState<string | null>(null);
  const [sceneImage, setSceneImage] = useState<string | null>(null);
  
  const [selectedBgId, setSelectedBgId] = useState<string>('');
  const [script, setScript] = useState('');
  const [enhancing, setEnhancing] = useState(false);
  const [progress, setProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: number | undefined;
    if (identityState === 'GENERATING' || identityState === 'ISOLATING' || processing) {
      interval = window.setInterval(() => {
        setLoadingTextIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [identityState, processing]);

  const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleStartProcess = () => {
    if (fileInputRef.current) fileInputRef.current.click();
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
        }
      } catch (err) {
        setIdentityState('UPLOAD');
        setValidationError('System error during ingestion.');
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
      setValidationError("Failed to isolate subject.");
    }
  };

  const handleRealIdentityGeneration = async (isolatedDataUrl: string, mimeType: string) => {
    setIdentityState('GENERATING');
    setProgress(0);
    const progressInterval = window.setInterval(() => {
      setProgress((prev) => (prev >= 98 ? prev : prev + Math.random() * 2));
    }, 300);

    try {
      const cleanBase64 = isolatedDataUrl.includes('base64,') ? isolatedDataUrl.split('base64,')[1] : isolatedDataUrl;
      const generatedTwin = await generateMasterFace(cleanBase64, mimeType);
      clearInterval(progressInterval);
      setProgress(100);
      setTimeout(() => {
        setTwinImage(generatedTwin);
        setIdentityState('REVIEW');
      }, 500);
    } catch (err) {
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

  const handleGeneratePreview = async () => {
    if (!twinImage || !selectedBgId) return;
    setProcessing(true);
    const selectedEnv = ENV_OPTIONS.find(e => e.id === selectedBgId);
    if (!selectedEnv) return;

    try {
      const preview = await generateScene(twinImage, selectedEnv.aiPrompt);
      setSceneImage(preview);
    } catch (err) {
      setValidationError("Production Preview Error: Failed to synthesize environment.");
    } finally {
      setProcessing(false);
    }
  };

  const handleEnhanceScript = async () => {
    if (!script) return;
    setEnhancing(true);
    const enhanced = await generateScriptEnhancement(script);
    setScript(enhanced);
    setEnhancing(false);
  };

  const handleGenerateVideo = async () => {
    setProcessing(true);
    setTimeout(() => {
        setProcessing(false);
        navigate('/app');
    }, 2000);
  };

  const steps = [
    { num: 1, title: 'Identity Lock', icon: ShieldCheck },
    { num: 2, title: 'Environment', icon: ImageIcon },
    { num: 3, title: 'Script Synthesis', icon: FileText },
    { num: 4, title: 'Production', icon: Wand2 },
  ];

  return (
    <AppLayout user={MOCK_USER}>
      <div className="max-w-6xl mx-auto">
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
                  <Zap className="text-maroon-900 animate-pulse" size={40} />
                </div>
              </div>
              <h3 className="text-4xl font-black text-gray-900 tracking-tight mb-4 italic uppercase">Production Rendering Active</h3>
              <p className="text-gray-500 max-w-md mx-auto text-lg leading-relaxed">{LOADING_MESSAGES[loadingTextIndex]}</p>
            </div>
          ) : (
             <>
                {step === 1 && (
                  <div className="flex-1 flex flex-col p-10 sm:p-16">
                    {(identityState === 'UPLOAD' || identityState === 'ERROR') && (
                      <div className="flex-1 flex flex-col items-center justify-center animate-in fade-in duration-500">
                        <div className="text-center mb-12 max-w-xl">
                          <h2 className="text-4xl font-black text-gray-900 tracking-tighter mb-4 uppercase">Lock Digital Identity</h2>
                          <p className="text-gray-500 text-lg">Upload a selfie to anchor your geometry. Our 8K CGI engine will preserve your exact beard, hairline, and features.</p>
                        </div>
                        {validationError && (
                          <div className="mb-10 w-full max-w-lg bg-red-50 border-2 border-red-200 p-6 rounded-[2rem] flex flex-col items-center text-center gap-4 animate-in slide-in-from-top-4 shadow-xl">
                            <AlertCircle className="text-maroon-900" size={28} />
                            <p className="text-sm font-bold text-gray-900 leading-relaxed">{validationError}</p>
                            <button onClick={() => setIdentityState('UPLOAD')} className="text-maroon-900 font-black uppercase text-[10px] tracking-widest border-b-2 border-maroon-900">Try Again</button>
                          </div>
                        )}
                        <div onClick={handleStartProcess} className="w-full max-w-xl group relative cursor-pointer">
                          <div className="absolute -inset-2 bg-gradient-to-br from-maroon-600 to-maroon-900 rounded-[2rem] blur-xl opacity-0 group-hover:opacity-20 transition duration-1000"></div>
                          <div className="relative aspect-video bg-white border-2 border-dashed border-gray-200 rounded-[2rem] flex flex-col items-center justify-center p-12 transition-all hover:border-maroon-900 group-hover:bg-maroon-50/20 group-hover:scale-[1.01]">
                            <div className="w-24 h-24 bg-maroon-900 text-white rounded-3xl flex items-center justify-center mb-8 shadow-2xl shadow-maroon-900/30 group-hover:rotate-6 transition-transform">
                              <Camera size={40} />
                            </div>
                            <h4 className="text-xl font-black text-gray-900 uppercase tracking-widest text-center">Select Reference Portrait</h4>
                            <p className="text-gray-400 text-sm mt-3 font-medium text-center italic">8K CGI Re-rendering Engine Active</p>
                          </div>
                          <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                        </div>
                      </div>
                    )}
                    {(identityState === 'SCANNING' || identityState === 'ISOLATING' || identityState === 'GENERATING') && (
                      <div className="flex-1 flex flex-col items-center justify-center p-16 animate-in fade-in duration-1000 text-center">
                        <div className="relative w-80 h-80 mb-16">
                          <div className="absolute inset-0 rounded-full border border-maroon-100 animate-[ping_3s_linear_infinite]"></div>
                          <div className="absolute inset-0 flex items-center justify-center">
                            {identityState === 'SCANNING' ? <ShieldCheck className="text-maroon-900" size={100} /> : <Zap className="text-maroon-900 animate-pulse" size={100} />}
                          </div>
                        </div>
                        <h3 className="text-3xl font-black text-maroon-900 tracking-[0.15em] uppercase italic">{LOADING_MESSAGES[loadingTextIndex]}</h3>
                        {identityState === 'GENERATING' && (
                           <div className="w-64 h-2 bg-gray-100 rounded-full mt-8 overflow-hidden">
                              <div className="h-full bg-maroon-900 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                           </div>
                        )}
                      </div>
                    )}
                    {identityState === 'REVIEW' && (
                      <div className="flex-1 flex flex-col animate-in slide-in-from-bottom-12 duration-700 p-10">
                        <h2 className="text-4xl font-black text-gray-900 tracking-tighter uppercase mb-10 text-center">Digital Identity Anchored</h2>
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                          <div className="flex flex-col gap-2">
                             <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Original</span>
                             <img src={image!} className="aspect-square object-cover rounded-[2rem] border border-gray-100" />
                          </div>
                          <div className="flex flex-col gap-2">
                             <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Isolated</span>
                             <img src={isolatedImage!} className="aspect-square object-cover rounded-[2rem] border border-gray-100 bg-gray-50" />
                          </div>
                          <div className="flex flex-col gap-2">
                             <span className="text-[10px] font-black uppercase tracking-widest text-maroon-900">8K Identity Lock</span>
                             <img src={twinImage!} className="aspect-square object-cover rounded-[2rem] border-4 border-maroon-900 shadow-2xl" />
                          </div>
                        </div>
                        <div className="flex flex-col items-center">
                          <button onClick={handleLockIdentity} className="px-16 py-6 bg-maroon-900 text-white rounded-[2rem] font-black tracking-[0.3em] uppercase text-sm shadow-2xl hover:bg-maroon-950 transition-all flex items-center gap-5">
                            <ShieldCheck size={24} /> Lock Identity & Continue
                          </button>
                        </div>
                      </div>
                    )}
                    {identityState === 'LOCKED' && (
                       <div className="flex-1 flex flex-col items-center justify-center p-20 animate-in zoom-in-110 duration-700 text-center">
                          <div className="w-32 h-32 bg-green-500 text-white rounded-[2.5rem] flex items-center justify-center mb-10 shadow-2xl"><MonitorCheck size={64} /></div>
                          <h3 className="text-5xl font-black text-gray-900 tracking-tighter uppercase italic mb-4">Identity Locked</h3>
                          <p className="text-gray-400 font-bold tracking-[0.2em] text-xs uppercase animate-pulse">Initializing Set Production...</p>
                       </div>
                    )}
                  </div>
                )}

                {step === 2 && (
                  <div className="flex-1 p-10 sm:p-16 animate-in slide-in-from-right-12 duration-700 overflow-y-auto">
                    <div className="mb-14 text-center">
                      <h2 className="text-5xl font-black text-gray-900 tracking-tighter uppercase italic">{sceneImage ? "Set Synthesis Complete" : "Choose Your Production Set"}</h2>
                    </div>
                    {!sceneImage ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-16">
                        {ENV_OPTIONS.map((env) => {
                          const Icon = env.icon;
                          const isSelected = selectedBgId === env.id;
                          return (
                            <div key={env.id} onClick={() => setSelectedBgId(env.id)} className={`group relative flex flex-col rounded-[2.5rem] overflow-hidden cursor-pointer border-[10px] transition-all duration-500 ${isSelected ? 'border-maroon-900 shadow-2xl scale-[1.05]' : 'border-white hover:border-gray-50 shadow-xl'}`}>
                              <div className="relative aspect-[4/5] overflow-hidden">
                                <img src={env.imageUrl} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>
                                <div className="absolute bottom-8 left-8 right-8">
                                  <div className="flex items-center gap-4 text-white">
                                    <div className={`p-3 rounded-2xl transition-all duration-500 ${isSelected ? 'bg-maroon-900' : 'bg-black/50'}`}><Icon size={24} /></div>
                                    <h4 className="text-2xl font-black uppercase tracking-tight">{env.name}</h4>
                                  </div>
                                </div>
                              </div>
                              <div className="p-8 bg-white text-center">
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{env.vibe}</p>
                                {isSelected && <div className="mt-4 flex items-center justify-center gap-2 text-maroon-900 font-black text-[10px] uppercase tracking-widest"><Check size={14} /> Set Selected</div>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10">
                        <div className="relative w-full max-w-lg rounded-[3rem] overflow-hidden shadow-2xl border-[12px] border-maroon-900">
                           <img src={sceneImage} className="w-full aspect-[9/16] object-cover" />
                           <div className="absolute bottom-8 left-8 right-8 bg-black/60 backdrop-blur-md p-6 rounded-2xl text-white">
                             <p className="text-[10px] font-black uppercase tracking-[0.3em] mb-1 opacity-60">Production Result</p>
                             <p className="text-lg font-black uppercase">Photorealistic Master Synthesis</p>
                           </div>
                        </div>
                        <button onClick={() => setSceneImage(null)} className="mt-12 flex items-center gap-3 text-gray-400 hover:text-maroon-900 font-black uppercase tracking-[0.2em] text-[10px] transition-all">
                          <RefreshCcw size={16} /> Re-Synthesize Scene
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {step === 3 && (
                    <div className="flex-1 max-w-4xl mx-auto w-full p-12 sm:p-20 animate-in slide-in-from-right-12 duration-700 flex flex-col items-center">
                        <div className="mb-14 text-center">
                            <h2 className="text-5xl font-black text-gray-900 tracking-tighter uppercase italic">Script Synthesis</h2>
                            <p className="text-gray-400 mt-2 font-bold tracking-widest text-xs uppercase italic">Synchronizing narration with digital anchor</p>
                        </div>
                        <div className="w-full relative max-w-2xl">
                            <textarea value={script} onChange={(e) => setScript(e.target.value)} className="w-full h-72 p-12 rounded-[3rem] border-2 border-gray-100 focus:border-maroon-900 outline-none transition-all resize-none text-2xl leading-relaxed font-bold shadow-2xl shadow-black/5" placeholder="Enter your script..." />
                            <button onClick={handleEnhanceScript} disabled={enhancing || !script} className="absolute bottom-8 right-8 flex items-center gap-4 bg-gray-900 text-white px-8 py-5 rounded-[1.8rem] text-[10px] font-black tracking-[0.4em] uppercase shadow-2xl hover:scale-105 transition-all disabled:opacity-50">
                                {enhancing ? <Loader2 className="animate-spin" size={20} /> : <Wand2 size={20} />} AI Polish
                            </button>
                        </div>
                    </div>
                )}

                <div className="mt-auto bg-white border-t border-gray-100 p-10 flex justify-between items-center px-16">
                    <button onClick={() => setStep(s => Math.max(1, s - 1))} disabled={processing} className={`px-10 py-5 rounded-2xl font-black text-[10px] uppercase tracking-[0.4em] text-gray-400 hover:text-maroon-900 transition-all ${step === 1 ? 'opacity-0 pointer-events-none' : ''}`}>
                        <ArrowLeft size={20} className="inline mr-2" /> Back
                    </button>
                    {step === 2 && !sceneImage ? (
                        <button onClick={handleGeneratePreview} disabled={!selectedBgId || processing} className="group px-16 py-6 bg-maroon-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.4em] hover:bg-maroon-950 transition-all shadow-2xl flex items-center gap-5 disabled:opacity-50">
                            <Sparkles size={20} /> OK • Confirm & Synthesize Set
                        </button>
                    ) : step === 2 && sceneImage ? (
                        <button onClick={() => setStep(3)} className="group px-16 py-6 bg-maroon-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.4em] hover:bg-maroon-950 transition-all shadow-2xl flex items-center gap-5">
                            Continue to Scripting <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                    ) : step === 3 ? (
                        <button onClick={handleGenerateVideo} disabled={!script || processing} className="group px-16 py-6 bg-maroon-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.4em] hover:bg-maroon-950 transition-all shadow-2xl flex items-center gap-5 disabled:opacity-50">
                            <Wand2 size={24} className="group-hover:rotate-12 transition-transform" /> Start Production
                        </button>
                    ) : null}
                </div>
              </>
            )}
          </div>
        </div>
    </AppLayout>
  );
};

export default CreateTwin;
