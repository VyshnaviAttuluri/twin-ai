import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Check, Zap, Globe, Smartphone } from 'lucide-react';
import { MarketingLayout } from '../components/Layout';
import { PRICING_PLANS } from '../services/mockDb';

const Marketing: React.FC = () => {
  const navigate = useNavigate();

  return (
    <MarketingLayout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-white pb-16 pt-20 lg:pt-32 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="lg:grid lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6 text-center lg:text-left">
              <div className="inline-flex items-center rounded-full border border-maroon-200 bg-maroon-50 px-3 py-1 text-sm font-medium text-maroon-800 mb-6">
                <span className="flex h-2 w-2 rounded-full bg-maroon-600 mr-2"></span>
                Now with AI Voice Cloning
              </div>
              <h1 className="text-5xl font-extrabold tracking-tight text-gray-900 sm:text-6xl mb-6">
                Create Your <span className="text-maroon-900">AI Twin</span> for Reels & TikTok
              </h1>
              <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto lg:mx-0">
                Generate hyper-realistic talking avatar videos in seconds. Perfect for content creators, influencers, and businesses scaling their short-form video strategy.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <button onClick={() => navigate('/app')} className="w-full sm:w-auto px-8 py-4 bg-maroon-900 text-white rounded-xl font-bold text-lg hover:bg-maroon-800 transition shadow-xl shadow-maroon-900/20">
                  Create My Twin
                </button>
                <button className="w-full sm:w-auto px-8 py-4 bg-white text-gray-700 border border-gray-200 rounded-xl font-bold text-lg hover:bg-gray-50 transition flex items-center justify-center gap-2">
                  <Play size={20} className="fill-current" /> View Demo
                </button>
              </div>
            </div>
            <div className="lg:col-span-6 mt-16 lg:mt-0 relative">
              <div className="relative rounded-2xl bg-gray-900 shadow-2xl overflow-hidden aspect-[9/16] max-w-xs mx-auto transform rotate-[-2deg] hover:rotate-0 transition duration-500">
                 <img src="https://picsum.photos/400/700?random=10" alt="App Demo" className="opacity-80 object-cover w-full h-full" />
                 <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                        <Play className="text-white fill-current" size={32} />
                    </div>
                 </div>
                 <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent text-white">
                    <p className="font-bold">@alex_creator</p>
                    <p className="text-sm opacity-90">This video was 100% AI generated! 🤯 #aitwin</p>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-gray-900">How It Works</h2>
                <p className="mt-4 text-gray-600">Go from selfie to viral video in 3 simple steps.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-12">
                {[
                    { icon: Smartphone, title: '1. Upload Selfie', desc: 'Upload a high-quality portrait or take a selfie directly.' },
                    { icon: Zap, title: '2. Input Script', desc: 'Type your text or upload audio. Our AI syncs lips perfectly.' },
                    { icon: Globe, title: '3. Download & Post', desc: 'Get a 9:16 vertical MP4 ready for Instagram, TikTok, or Shorts.' }
                ].map((feature, idx) => (
                    <div key={idx} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
                        <div className="w-12 h-12 bg-maroon-100 rounded-lg flex items-center justify-center text-maroon-900 mb-6">
                            <feature.icon size={24} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                        <p className="text-gray-600">{feature.desc}</p>
                    </div>
                ))}
            </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">Simple, Transparent Pricing</h2>
            <p className="mt-4 text-gray-600">Start for free, upgrade as you grow.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {PRICING_PLANS.map((plan) => (
                <div key={plan.id} className={`relative p-8 rounded-3xl border ${plan.id === 'PRO' ? 'border-maroon-900 bg-maroon-50' : 'border-gray-200 bg-white'} flex flex-col`}>
                    {plan.id === 'PRO' && (
                        <div className="absolute top-0 right-0 transform translate-x-2 -translate-y-2">
                             <span className="bg-maroon-900 text-white text-xs font-bold px-3 py-1 rounded-full uppercase">Popular</span>
                        </div>
                    )}
                    <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                    <div className="mt-4 mb-6">
                        <span className="text-4xl font-extrabold text-gray-900">${plan.price}</span>
                        <span className="text-gray-500">/month</span>
                    </div>
                    <ul className="space-y-4 mb-8 flex-1">
                        {plan.features.map((feat, i) => (
                            <li key={i} className="flex items-start">
                                <Check size={20} className="text-maroon-900 mr-3 shrink-0" />
                                <span className="text-gray-600 text-sm">{feat}</span>
                            </li>
                        ))}
                    </ul>
                    <button onClick={() => navigate('/app')} className={`w-full py-3 rounded-xl font-bold transition ${plan.id === 'PRO' ? 'bg-maroon-900 text-white hover:bg-maroon-800' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}>
                        {plan.id === 'FREE' ? 'Get Started Free' : 'Subscribe Now'}
                    </button>
                </div>
            ))}
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
};

export default Marketing;
