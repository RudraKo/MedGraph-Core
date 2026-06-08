import React, { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { useCheckInteractions } from '../hooks/useCheckInteractions';
import { AlertTriangle, ShieldAlert, Activity, CheckCircle, Info, Beaker, BookOpen, AlertCircle } from 'lucide-react';

export const InteractionReportPage: React.FC = () => {
  const [inputValue, setInputValue] = useState('');
  const [drugs, setDrugs] = useState<string[]>([]);
  
  const { mutate: checkInteractions, data, isPending, error } = useCheckInteractions();

  const handleAddDrug = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      const newDrugs = inputValue.split(',').map(d => d.trim().toUpperCase()).filter(Boolean);
      const uniqueNew = newDrugs.filter(d => !drugs.includes(d));
      if (uniqueNew.length > 0) {
        setDrugs([...drugs, ...uniqueNew]);
      }
      setInputValue('');
    }
  };

  const handleRemoveDrug = (drug: string) => {
    setDrugs(drugs.filter(d => d !== drug));
  };

  const handleGenerateReport = () => {
    if (drugs.length > 1) {
      checkInteractions(drugs);
    }
  };

  const reportData = data?.data;

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <PageHeader
        title="Interaction Engine"
        description="Generate a transparent clinical interaction report. Enter a list of medications to detect conflicts, mechanisms, and recommendations."
      />

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-200 mb-4">Select Medications</h3>
          <form onSubmit={handleAddDrug} className="flex gap-4">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g., Aspirin, Warfarin, Lisinopril..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 transition-colors"
            />
            <button 
              type="submit" 
              className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg transition-colors"
            >
              Add
            </button>
          </form>
        </div>

        {drugs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {drugs.map(drug => (
              <div key={drug} className="bg-slate-800 text-slate-200 px-3 py-1.5 rounded-full flex items-center gap-2 text-sm">
                <span className="font-semibold">{drug}</span>
                <button 
                  onClick={() => handleRemoveDrug(drug)}
                  className="text-slate-400 hover:text-red-400 transition-colors"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="pt-4 border-t border-slate-800">
          <button 
            onClick={handleGenerateReport} 
            disabled={drugs.length < 2 || isPending}
            className={`w-full flex justify-center py-3 font-semibold rounded-lg transition-colors ${
              drugs.length < 2 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                : 'bg-cyan-600 hover:bg-cyan-500 text-white'
            }`}
          >
            {isPending ? 'Analyzing interactions...' : 'Generate Interaction Report'}
          </button>
          {drugs.length < 2 && (
            <p className="text-xs text-slate-500 mt-2 text-center">Add at least two medications to run an interaction check.</p>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 flex items-start gap-4">
          <AlertCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-red-400 font-semibold mb-1">Engine Error</h4>
            <p className="text-sm text-red-300/80">Failed to analyze prescriptions.</p>
          </div>
        </div>
      )}

      {reportData && (
        <div className="space-y-6">
          {/* Transparent Score Banner */}
          <div className={`rounded-xl p-6 border flex items-start gap-5 ${
            reportData.clinical_band === 'Critical' ? 'bg-red-950/30 border-red-900/50 text-red-400' :
            reportData.clinical_band === 'High' ? 'bg-orange-950/30 border-orange-900/50 text-orange-400' :
            reportData.clinical_band === 'Moderate' ? 'bg-yellow-950/30 border-yellow-900/50 text-yellow-400' :
            'bg-emerald-950/30 border-emerald-900/50 text-emerald-400'
          }`}>
            <div className="shrink-0">
              {reportData.clinical_band === 'Critical' ? <ShieldAlert className="w-10 h-10" /> :
               reportData.clinical_band === 'High' ? <AlertTriangle className="w-10 h-10" /> :
               reportData.clinical_band === 'Moderate' ? <Activity className="w-10 h-10" /> :
               <CheckCircle className="w-10 h-10" />}
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight mb-1">
                Risk Score: {reportData.risk_score}/100 ({reportData.clinical_band})
              </h2>
              <p className="text-sm opacity-90 leading-relaxed font-medium">
                {reportData.explanation}
              </p>
            </div>
          </div>

          {/* Interaction Details List */}
          {reportData.interactions.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-200">Detailed Findings</h3>
              {reportData.interactions.map((interaction, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <div className={`px-6 py-4 border-b ${
                    interaction.severity === 'contraindicated' ? 'bg-red-950/20 border-red-900/30' :
                    interaction.severity === 'severe' ? 'bg-orange-950/20 border-orange-900/30' :
                    interaction.severity === 'moderate' ? 'bg-yellow-950/20 border-yellow-900/30' :
                    'bg-slate-800/50 border-slate-700/50'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-slate-100">{interaction.drug_a}</span>
                        <span className="text-slate-500">×</span>
                        <span className="font-bold text-slate-100">{interaction.drug_b}</span>
                      </div>
                      <span className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded ${
                        interaction.severity === 'contraindicated' ? 'bg-red-500/20 text-red-400' :
                        interaction.severity === 'severe' ? 'bg-orange-500/20 text-orange-400' :
                        interaction.severity === 'moderate' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-slate-700 text-slate-300'
                      }`}>
                        {interaction.severity}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-6 space-y-5">
                    <div className="flex gap-4">
                      <div className="shrink-0 mt-0.5"><Info className="w-5 h-5 text-cyan-500" /></div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-300 mb-1">Clinical Effect</h4>
                        <p className="text-slate-400 text-sm leading-relaxed">{interaction.explanation}</p>
                      </div>
                    </div>
                    
                    <div className="flex gap-4">
                      <div className="shrink-0 mt-0.5"><Beaker className="w-5 h-5 text-purple-400" /></div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-300 mb-1">Pharmacological Mechanism</h4>
                        <p className="text-slate-400 text-sm leading-relaxed">{interaction.mechanism}</p>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <div className="shrink-0 mt-0.5"><ShieldAlert className="w-5 h-5 text-emerald-400" /></div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-300 mb-1">Recommendation</h4>
                        <p className="text-slate-400 text-sm leading-relaxed">{interaction.recommendation}</p>
                      </div>
                    </div>

                    <div className="flex gap-4 pt-2 border-t border-slate-800/50">
                      <div className="shrink-0 mt-0.5"><BookOpen className="w-4 h-4 text-slate-500" /></div>
                      <div>
                        <p className="text-slate-500 text-xs font-medium">Source: {interaction.evidence_source}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-200 mb-2">No Interactions Detected</h3>
              <p className="text-slate-400 text-sm">The selected combination of medications does not have any known pharmacological conflicts in our clinical database.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
