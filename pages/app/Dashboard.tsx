import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Clock } from 'lucide-react';
import { AppLayout } from '../../components/Layout';
import { MOCK_USER, getJobs } from '../../services/mockDb';
import { TwinJob, TwinStatus } from '../../types';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<TwinJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getJobs().then(data => {
      setJobs(data);
      setLoading(false);
    });
  }, []);

  return (
    <AppLayout user={MOCK_USER}>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Your Twins</h2>
          <p className="text-gray-500 mt-1">Manage and download your generated videos.</p>
        </div>
        <button 
          onClick={() => navigate('/app/create')}
          className="flex items-center space-x-2 bg-maroon-900 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-maroon-800 transition shadow-lg shadow-maroon-900/10"
        >
          <Plus size={20} />
          <span>Create New Twin</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-96 bg-gray-200 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Create Card */}
          <div 
            onClick={() => navigate('/app/create')}
            className="group relative aspect-[9/16] rounded-2xl border-2 border-dashed border-gray-300 hover:border-maroon-900 bg-gray-50 hover:bg-maroon-50 transition cursor-pointer flex flex-col items-center justify-center text-center p-6"
          >
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4 group-hover:scale-110 transition">
              <Plus className="text-maroon-900" size={32} />
            </div>
            <h3 className="font-bold text-gray-900 group-hover:text-maroon-900">Create New</h3>
            <p className="text-sm text-gray-500 mt-2">Generate a talking avatar for Reels</p>
          </div>

          {/* Job Cards */}
          {jobs.map((job) => (
            <div key={job.id} className="relative aspect-[9/16] rounded-2xl overflow-hidden bg-gray-900 group shadow-md hover:shadow-xl transition">
              <img src={job.thumbnailUrl || job.sourceImageUrl} alt={job.name} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition" />
              
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent p-4 flex flex-col justify-end">
                <h3 className="text-white font-bold truncate">{job.name}</h3>
                <div className="flex justify-between items-center mt-2">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    job.status === TwinStatus.COMPLETED ? 'bg-green-500/20 text-green-400' :
                    job.status === TwinStatus.PROCESSING ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-gray-500/20 text-gray-400'
                  }`}>
                    {job.status}
                  </span>
                  <span className="text-xs text-gray-400">{new Date(job.createdAt).toLocaleDateString()}</span>
                </div>

                {job.status === TwinStatus.COMPLETED && (
                  <div className="mt-4 flex space-x-2">
                     <button className="flex-1 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white py-2 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2">
                        <Download size={16} /> Download
                     </button>
                  </div>
                )}
                
                {job.status === TwinStatus.PROCESSING && (
                   <div className="mt-4">
                     <div className="w-full bg-gray-700 h-1.5 rounded-full overflow-hidden">
                       <div className="bg-yellow-500 h-full w-2/3 animate-pulse"></div>
                     </div>
                     <p className="text-xs text-yellow-500 mt-1 flex items-center gap-1"><Clock size={10} /> Rendering...</p>
                   </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
};

export default Dashboard;
