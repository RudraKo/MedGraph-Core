import React, { useState, useEffect, useRef } from 'react';
import { Upload, FileText, AlertCircle, ShieldAlert, Loader2, UserCheck, Search, ZoomIn, ZoomOut, Maximize2, Filter } from 'lucide-react';
import { CytoscapeCanvas, type CytoscapeCanvasHandle } from '../components/ui/CytoscapeCanvas';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const DEMO_USERS = {
  patient_a: { email: 'patient_a@medgraph.ai', password: 'password123', role: 'patient', label: 'Patient A (Demo)' },
  patient_b: { email: 'patient_b@medgraph.ai', password: 'password123', role: 'patient', label: 'Patient B (Demo)' },
  doctor: { email: 'doctor@medgraph.ai', password: 'password123', role: 'doctor', label: 'Doctor (Demo)' },
};

interface PrescriptionListItem {
  id: string;
  upload_date: string;
  status: string;
  matched_drugs: string[];
}

interface PrescriptionDetails {
  id: string;
  patient_id: string;
  upload_date: string;
  status: string;
  matched_drugs: string[];
  extracted_tokens: Array<{
    text: string;
    matched_drug: string | null;
    confidence: number;
    is_known: boolean;
  }>;
  extracted_text: string;
  risk_score: number;
  risk_details: {
    total_weight: number;
    has_contraindicated: boolean;
    severity_counts: Record<string, number>;
  };
  cytoscape_graph: {
    nodes: Array<{ data: { id: string; label: string } }>;
    edges: Array<{ data: { id: string; source: string; target: string; severity: string; color: string; explanation: string } }>;
  };
}

export const PrescriptionUploadPage: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<keyof typeof DEMO_USERS>('patient_a');
  const [token, setToken] = useState<string | null>(null);
  const [prescriptions, setPrescriptions] = useState<PrescriptionListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [details, setDetails] = useState<PrescriptionDetails | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeEdgeInfo, setActiveEdgeInfo] = useState<{ pair: string; severity: string; explanation: string } | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  
  // Graph tools state
  const [graphSearch, setGraphSearch] = useState('');
  const [hiddenSeverities, setHiddenSeverities] = useState<string[]>([]);
  const canvasRef = useRef<CytoscapeCanvasHandle>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Authenticate user
  const authenticate = async (userKey: keyof typeof DEMO_USERS) => {
    const user = DEMO_USERS[userKey];
    setToken(null);
    try {
      // 1. Try register
      await fetch(`${BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: user.password, role: user.role, phone: '555-1234' }),
      });
    } catch (e) {
      // Ignore conflict
    }

    try {
      // 2. Login
      const response = await fetch(`${BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: user.password }),
      });
      if (response.ok) {
        const data = await response.json();
        setToken(data.access_token);
        setCurrentUser(userKey);
        setSelectedId(null);
        setDetails(null);
      } else {
        setUploadError('Authentication failed. Please ensure the backend is running.');
      }
    } catch (e) {
      setUploadError('Network error trying to connect to the backend server.');
    }
  };

  // Run on mount or user switch
  useEffect(() => {
    authenticate(currentUser);
  }, [currentUser]);

  // Load prescription list
  const fetchPrescriptions = async () => {
    if (!token) return;
    setLoadingList(true);
    try {
      const response = await fetch(`${BASE_URL}/api/v1/prescriptions/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setPrescriptions(data.prescriptions || []);
      }
    } catch (e) {
      console.error('Failed to load prescriptions', e);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchPrescriptions();
    }
  }, [token]);

  // Polling for selected prescription if PENDING
  useEffect(() => {
    if (!token || !selectedId) return;

    const fetchDetails = async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/v1/prescriptions/${selectedId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.ok) {
          const data = (await response.json()) as PrescriptionDetails;
          setDetails(data);
          
          // If status is still pending, poll again
          if (data.status === 'PENDING') {
            setTimeout(fetchDetails, 2000);
          }
        }
      } catch (e) {
        console.error('Failed to load details', e);
      }
    };

    fetchDetails();
  }, [token, selectedId]);

  // Select prescription
  const handleSelectPrescription = (id: string) => {
    setSelectedId(id);
    setDetails(null);
    setActiveEdgeInfo(null);
    setIsReviewing(true); // Always start in review mode when selecting a prescription
  };

  // Upload handler
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await fetch(`${BASE_URL}/api/v1/prescriptions/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        // Refresh list and select the new prescription
        await fetchPrescriptions();
        handleSelectPrescription(data.prescription_id);
      } else {
        const errData = await response.json();
        setUploadError(errData.detail || 'Upload failed.');
      }
    } catch (e) {
      setUploadError('Network error uploading prescription image.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Color code based on safety score
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5';
    if (score >= 70) return 'text-amber-400 border-amber-500/20 bg-amber-500/5';
    if (score >= 50) return 'text-orange-400 border-orange-500/20 bg-orange-500/5';
    return 'text-rose-400 border-rose-500/20 bg-rose-500/5';
  };

  const toggleSeverityFilter = (sev: string) => {
    setHiddenSeverities(prev => 
      prev.includes(sev) ? prev.filter(s => s !== sev) : [...prev, sev]
    );
  };

  return (
    <div className="space-y-8">
      {/* Top Banner - Role Switcher */}
      <div className="bg-slate-950/60 backdrop-blur-md border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-xl">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">Multi-Tenant Simulation</h2>
            <p className="text-xs text-slate-400">Switch roles to test prescription privacy and data isolation.</p>
          </div>
        </div>
        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
          {Object.entries(DEMO_USERS).map(([key, value]) => (
            <button
              key={key}
              onClick={() => authenticate(key as keyof typeof DEMO_USERS)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                currentUser === key
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-lg'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {value.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Upload Box & List */}
        <div className="lg:col-span-4 space-y-6">
          {/* Upload card */}
          <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Analyze New Prescription</h3>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-800 hover:border-cyan-500/50 hover:bg-slate-900/20 transition-all rounded-xl p-6 text-center cursor-pointer flex flex-col items-center justify-center space-y-3"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/png, image/jpeg, image/webp"
                className="hidden"
              />
              {uploading ? (
                <Loader2 className="w-10 h-10 text-cyan-400 animate-spin" />
              ) : (
                <Upload className="w-10 h-10 text-slate-500 group-hover:text-cyan-400" />
              )}
              <div>
                <p className="text-xs font-bold text-slate-300">Upload prescription image</p>
                <p className="text-[10px] text-slate-500 mt-1">PNG, JPG, WEBP up to 5MB</p>
              </div>
            </div>

            {uploadError && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex items-start space-x-2.5 text-xs text-rose-400">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>

          {/* List card */}
          <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Your Prescriptions</h3>
            {loadingList ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 text-cyan-500 animate-spin" />
              </div>
            ) : prescriptions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No prescriptions uploaded yet.</p>
            ) : (
              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {prescriptions.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelectPrescription(p.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                      selectedId === p.id
                        ? 'bg-cyan-500/10 border-cyan-500/40 text-slate-100'
                        : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="truncate space-y-1">
                      <p className="text-xs font-bold truncate">ID: {p.id.slice(0, 8)}...</p>
                      <p className="text-[10px] text-slate-500">
                        {new Date(p.upload_date).toLocaleDateString()} {new Date(p.upload_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <div>
                      {p.status === 'PROCESSED' && (
                        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[9px] font-bold">
                          Success
                        </span>
                      )}
                      {p.status === 'PENDING' && (
                        <span className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded-full text-[9px] font-bold flex items-center gap-1">
                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                          Processing
                        </span>
                      )}
                      {p.status === 'FAILED' && (
                        <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full text-[9px] font-bold">
                          Failed
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Interactive Details Panel */}
        <div className="lg:col-span-8">
          {!selectedId ? (
            <div className="bg-slate-950/20 border border-slate-800 border-dashed rounded-2xl p-12 text-center h-[550px] flex flex-col items-center justify-center space-y-4">
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-slate-500">
                <FileText className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-300">No Prescription Selected</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Upload a prescription or select one from your dashboard list to view the clinical graph and safety score.
                </p>
              </div>
            </div>
          ) : !details ? (
            <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-8 h-[550px] flex flex-col items-center justify-center space-y-4">
              <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
              <p className="text-xs text-slate-400">Loading prescription analysis...</p>
            </div>
          ) : details.status === 'PENDING' ? (
            <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-8 h-[550px] flex flex-col items-center justify-center space-y-4">
              <Loader2 className="w-10 h-10 text-cyan-400 animate-spin" />
              <h3 className="text-sm font-bold text-slate-200">Analyzing Prescription</h3>
              <p className="text-xs text-slate-400 text-center max-w-xs">
                Running OpenCV pre-processing filters, binarization, and local Tesseract character recognition engine...
              </p>
            </div>
          ) : details.status === 'FAILED' ? (
            <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-8 h-[550px] flex flex-col items-center justify-center space-y-3 text-center">
              <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-200">Analysis Failed</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Tesseract failed to extract recognizable text blocks or drug names. Please ensure the prescription is legible and well-lit.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Score & OCR Summary Header */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Score Widget */}
                <div className={`border rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-2 ${getScoreColor(details.risk_score)}`}>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Safety Index</p>
                  <div className="text-4xl font-extrabold tracking-tight">{details.risk_score}</div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-950/30">
                    {details.risk_score >= 90 ? 'SAFE' : details.risk_score >= 70 ? 'MODERATE RISK' : details.risk_score >= 50 ? 'HIGH RISK' : 'CRITICAL'}
                  </span>
                </div>

                {/* Extracted Text */}
                <div className="md:col-span-2 bg-slate-950/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">OCR Transcribed Text</h4>
                    <p className="text-xs font-mono bg-slate-900/60 p-2.5 rounded-xl text-slate-300 border border-slate-900 max-h-[70px] overflow-y-auto">
                      {details.extracted_text || 'No text extracted'}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center space-x-2 text-[10px] text-slate-400">
                    <span className="font-bold text-slate-300">Resolved Drugs:</span>
                    <span>{details.matched_drugs.join(', ') || 'None'}</span>
                  </div>
                </div>
              </div>

              {/* Token Review Mode OR Interactive Network Graph */}
              {isReviewing ? (
                <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-200">Review Extracted Medications</h3>
                      <p className="text-xs text-slate-400 mt-1">Verify OCR tokens before generating clinical network graph.</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {details.extracted_tokens.map((token, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-col border rounded-xl p-3 min-w-[120px] transition-colors ${
                          token.is_known
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-900 border-slate-700 opacity-60'
                        }`}
                      >
                        <span className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${
                          token.is_known ? 'text-emerald-400' : 'text-slate-500'
                        }`}>
                          {token.is_known ? 'Recognized' : 'Unknown'}
                        </span>
                        <span className="text-sm font-bold text-slate-200">{token.text}</span>
                        {token.is_known && token.matched_drug && (
                          <div className="mt-2 pt-2 border-t border-emerald-500/20 flex items-center justify-between">
                            <span className="text-[10px] text-emerald-300 font-medium truncate max-w-[80px]">
                              {token.matched_drug}
                            </span>
                            <span className="text-[10px] bg-emerald-500/20 px-1.5 py-0.5 rounded text-emerald-400 font-bold">
                              {Math.round(token.confidence * 100)}%
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                    {details.extracted_tokens.length === 0 && (
                      <p className="text-xs text-slate-500 italic">No tokens could be extracted from this image.</p>
                    )}
                  </div>

                  <div className="flex justify-end pt-4">
                    <button
                      onClick={() => setIsReviewing(false)}
                      className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-bold rounded-xl transition-colors shadow-lg shadow-cyan-500/20"
                    >
                      Confirm & View Graph
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-200">Clinical Medication Network</h3>
                      <p className="text-xs text-slate-400">Click on drug conflict edges to view interactions.</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => setIsReviewing(true)}
                        className="text-[10px] font-bold text-slate-400 hover:text-cyan-400 border border-slate-700 hover:border-cyan-500/30 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Back to Review
                      </button>
                      {details.risk_details?.has_contraindicated && (
                        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-3 py-1 rounded-xl flex items-center gap-1.5 text-[10px] font-bold">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Contraindicated Regimen Capped
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Graph Toolbar */}
                  <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                    <div className="relative flex-1 w-full">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Search nodes..."
                        value={graphSearch}
                        onChange={(e) => setGraphSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-cyan-500/50"
                      />
                    </div>
                    
                    <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg p-1 shrink-0">
                      <button onClick={() => canvasRef.current?.zoomIn()} className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded">
                        <ZoomIn className="w-4 h-4" />
                      </button>
                      <button onClick={() => canvasRef.current?.zoomOut()} className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded">
                        <ZoomOut className="w-4 h-4" />
                      </button>
                      <button onClick={() => canvasRef.current?.fitView()} className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded border-l border-slate-700">
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                      <Filter className="w-4 h-4 text-slate-500 mr-1" />
                      {['contraindicated', 'severe', 'moderate'].map(sev => {
                        const isHidden = hiddenSeverities.includes(sev);
                        return (
                          <button
                            key={sev}
                            onClick={() => toggleSeverityFilter(sev)}
                            className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors ${
                              !isHidden 
                                ? sev === 'contraindicated' ? 'bg-rose-500/20 text-rose-400' 
                                : sev === 'severe' ? 'bg-orange-500/20 text-orange-400' 
                                : 'bg-amber-500/20 text-amber-400'
                                : 'bg-slate-800 text-slate-500 opacity-50'
                            }`}
                          >
                            {sev.slice(0,3)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cytoscape Canvas */}
                  <div className="h-[380px] w-full">
                    <CytoscapeCanvas
                      ref={canvasRef}
                      elements={details.cytoscape_graph}
                      searchTerm={graphSearch}
                      hiddenSeverities={hiddenSeverities}
                      onEdgeClick={(explanation, severity, pair) => setActiveEdgeInfo({ explanation, severity, pair })}
                    />
                  </div>

                  {/* Selected Edge Info Box */}
                  {activeEdgeInfo ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 animate-fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200">{activeEdgeInfo.pair}</span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          activeEdgeInfo.severity === 'contraindicated' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' :
                          activeEdgeInfo.severity === 'severe' ? 'bg-orange-500/10 border-orange-500/20 text-orange-400' :
                          'bg-amber-500/10 border-amber-500/20 text-amber-400'
                        }`}>
                          {activeEdgeInfo.severity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{activeEdgeInfo.explanation}</p>
                    </div>
                  ) : (
                    <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-3.5 text-center text-xs text-slate-500">
                      Click any network link in the graph above to view interaction details.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
