import React, { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { useScheduleGenerator, type MedicationDosage } from '../hooks/useScheduleGenerator';
import { Clock, Plus, Trash2, Calendar, CheckCircle, AlertTriangle, Info, ShieldAlert } from 'lucide-react';

export const ScheduleGeneratorPage: React.FC = () => {
  const [dosages, setDosages] = useState<MedicationDosage[]>([
    { drug_name: '', frequency: 1 },
    { drug_name: '', frequency: 1 }
  ]);
  
  const { mutate: generateSchedule, data, isPending, error } = useScheduleGenerator();

  const handleAddMedication = () => {
    setDosages([...dosages, { drug_name: '', frequency: 1 }]);
  };

  const handleRemoveMedication = (index: number) => {
    const newDosages = [...dosages];
    newDosages.splice(index, 1);
    setDosages(newDosages);
  };

  const handleUpdateMedication = (index: number, field: keyof MedicationDosage, value: string | number) => {
    const newDosages = [...dosages];
    newDosages[index] = { ...newDosages[index], [field]: value };
    setDosages(newDosages);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validDosages = dosages.filter(d => d.drug_name.trim() !== '' && d.frequency > 0);
    if (validDosages.length > 0) {
      generateSchedule(validDosages);
    }
  };

  const scheduleData = data?.data;
  const isErrorStr = typeof error === 'string' ? error : (error as any)?.response?.data?.detail || (error as any)?.message;

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <PageHeader
        title="Medication Schedule Generator"
        description="Generate an optimized daily timeline. The engine mathematically spaces out interacting medications to ensure safety and maximum efficacy."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Input Panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-6 flex items-center gap-2">
              <Plus className="w-4 h-4 text-cyan-400" />
              Prescription Input
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              {dosages.map((dosage, index) => (
                <div key={index} className="flex gap-3 items-start">
                  <div className="flex-1 space-y-1">
                    <label className="text-[10px] text-slate-500 font-semibold uppercase px-1">Medication</label>
                    <input
                      type="text"
                      value={dosage.drug_name}
                      onChange={(e) => handleUpdateMedication(index, 'drug_name', e.target.value)}
                      placeholder="e.g., Aspirin"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      required
                    />
                  </div>
                  <div className="w-24 space-y-1">
                    <label className="text-[10px] text-slate-500 font-semibold uppercase px-1">Doses/Day</label>
                    <input
                      type="number"
                      min="1"
                      max="6"
                      value={dosage.frequency}
                      onChange={(e) => handleUpdateMedication(index, 'frequency', parseInt(e.target.value) || 1)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      required
                    />
                  </div>
                  <div className="pt-6">
                    <button
                      type="button"
                      onClick={() => handleRemoveMedication(index)}
                      className="p-2.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
                      disabled={dosages.length <= 1}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              
              <button
                type="button"
                onClick={handleAddMedication}
                className="w-full py-3 border-2 border-dashed border-slate-800 rounded-xl text-xs font-semibold text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all flex justify-center items-center gap-2 mt-2"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Medication
              </button>

              <div className="pt-4 border-t border-slate-800/50 mt-6">
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full py-3.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-cyan-900/20 flex justify-center items-center gap-2"
                >
                  {isPending ? 'Optimizing Schedule...' : 'Generate Safe Timeline'}
                </button>
              </div>
            </form>
          </div>

          {isErrorStr && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-rose-400 mb-1">Optimization Failed</h4>
                <p className="text-xs text-rose-300/80">{isErrorStr}</p>
              </div>
            </div>
          )}
        </div>

        {/* Output Panel */}
        <div className="lg:col-span-7">
          {!scheduleData ? (
            <div className="bg-slate-950/40 border border-slate-800 border-dashed rounded-2xl p-12 text-center h-full flex flex-col items-center justify-center space-y-4">
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-slate-500">
                <Calendar className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-300">No Schedule Generated</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Add your daily medications on the left and generate a safe timeline to avoid adverse drug interactions.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {/* Reasoning Box */}
              <div className={`rounded-2xl p-6 border ${
                scheduleData.notes.includes("WARNING") 
                  ? 'bg-orange-500/10 border-orange-500/20' 
                  : 'bg-emerald-500/5 border-emerald-500/20'
              }`}>
                <div className="flex items-start gap-3">
                  {scheduleData.notes.includes("WARNING") ? (
                    <AlertTriangle className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h3 className={`text-sm font-bold mb-2 ${
                      scheduleData.notes.includes("WARNING") ? 'text-orange-400' : 'text-emerald-400'
                    }`}>
                      Clinical Reasoning
                    </h3>
                    <div className="text-xs font-medium leading-relaxed text-slate-300 space-y-2">
                      {scheduleData.notes.split('. ').map((note, i) => 
                        note.trim() ? <p key={i}>{note.trim()}{note.endsWith('.') ? '' : '.'}</p> : null
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Timeline Container */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-8">Daily Regimen</h3>
                
                {/* Timeline Line */}
                <div className="absolute left-[47px] top-[80px] bottom-10 w-0.5 bg-slate-800/80"></div>
                
                <div className="space-y-8 relative z-10">
                  {scheduleData.schedule.map((slot, index) => (
                    <div key={index} className="flex gap-6 items-start group">
                      {/* Time Block */}
                      <div className="w-16 shrink-0 text-right">
                        <span className="text-sm font-black tracking-tight text-slate-300 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 shadow-sm">
                          {slot.time}
                        </span>
                      </div>

                      {/* Node / Line marker */}
                      <div className="relative flex flex-col items-center shrink-0 mt-2">
                        <div className="w-3 h-3 rounded-full bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)] border-2 border-slate-900 transition-transform group-hover:scale-125 z-10" />
                      </div>

                      {/* Content Block */}
                      <div className="flex-1 pb-2">
                        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 transition-colors group-hover:border-cyan-500/30">
                          <div className="flex flex-wrap gap-2">
                            {slot.medications.map((med, i) => (
                              <div key={i} className="bg-slate-900 border border-slate-700 text-cyan-50 px-3 py-1.5 rounded-lg text-xs font-bold tracking-wide shadow-sm flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                                {med}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {scheduleData.schedule.length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-8">
                      No medications scheduled.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
