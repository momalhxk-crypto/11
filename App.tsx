import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Vault from './components/Vault';
import Notepad from './components/Notepad';
import AIChat from './components/AIChat';
import ActivityLog from './components/ActivityLog';
import Settings from './components/Settings';
import { AppView, VaultFile, VaultNote, ActivityLogEntry, ChatMessage, EmergencyCode } from './types';
import { MOCK_FILES, MOCK_NOTES, INITIAL_SECURITY_METRICS, MOCK_ACTIVITY_LOGS, INITIAL_EMERGENCY_CODES } from './services/mockData';
import { Lock, AlertTriangle, Shield, Key, Bot, Clock, ArrowRight, RefreshCw, ChevronLeft, Siren } from 'lucide-react';

const App: React.FC = () => {
  // Navigation & Data State
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [encryptionMode, setEncryptionMode] = useState('AES-256-GCM');
  const [files, setFiles] = useState<VaultFile[]>(MOCK_FILES);
  const [notes, setNotes] = useState<VaultNote[]>(MOCK_NOTES);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>(MOCK_ACTIVITY_LOGS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'ai', text: 'Hello. I am a sandboxed AI assistant. I do not have access to your vault files or encryption keys.' }
  ]);
  const [emergencyCodes, setEmergencyCodes] = useState<EmergencyCode[]>(INITIAL_EMERGENCY_CODES);

  // --- Security / Login State ---
  const [isLocked, setIsLocked] = useState(true);
  // Default step is now password, removed 'method' selection
  const [loginStep, setLoginStep] = useState<'password' | 'emergency'>('password');
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Security Enforcement State
  const [lockoutTimer, setLockoutTimer] = useState(0); // in seconds
  const [suspiciousFlag, setSuspiciousFlag] = useState(false);

  // Rate Limiting Timer Effect
  useEffect(() => {
    let interval: any;
    if (lockoutTimer > 0) {
      interval = setInterval(() => {
        setLockoutTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  // Helper to add logs
  const logActivity = (action: string, status: 'Success' | 'Warning' | 'Failed' = 'Success') => {
    const newLog: ActivityLogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      action,
      timestamp: new Date(),
      ipAddress: '192.168.1.105', 
      location: 'San Francisco, US', 
      device: 'Chrome / MacOS',
      status
    };
    setActivityLogs(prev => [newLog, ...prev]);
  };

  // --- Auth Handlers ---

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutTimer > 0) return;

    setIsLoading(true);
    setTimeout(() => {
        setIsLoading(false);
        // Demo password check
        if (inputValue === '123456789') { 
            completeLogin("Master Password");
        } else {
            handleFailure("Invalid Master Password");
        }
    }, 800);
  };

  const handleEmergencyLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutTimer > 0) return;

    setIsLoading(true);
    setTimeout(() => {
        setIsLoading(false);
        
        // Find if code exists and is unused
        const codeIndex = emergencyCodes.findIndex(c => c.code === inputValue && !c.isUsed);
        
        if (codeIndex !== -1) {
            // Mark as used
            const updatedCodes = [...emergencyCodes];
            updatedCodes[codeIndex].isUsed = true;
            setEmergencyCodes(updatedCodes);
            
            completeLogin("Emergency One-Time Passkey");
            logActivity("Emergency Access Used", "Warning");
        } else {
             // Check if used code was attempted
             const usedCode = emergencyCodes.find(c => c.code === inputValue && c.isUsed);
             if (usedCode) {
                 handleFailure("Expired/Used Emergency Code");
             } else {
                 handleFailure("Invalid Emergency Code");
             }
        }
    }, 1000);
  };

  const handleFailure = (reason: string) => {
      setSuspiciousFlag(true);
      logActivity(`Login Failed: ${reason}`, 'Warning');
      
      // IMMEDIATE 15-second lockout on ANY failure
      setLockoutTimer(15);
      setInputValue('');
  };

  const completeLogin = (method: string) => {
      setIsLocked(false);
      setIsLoading(false);
      setLoginStep('password');
      setInputValue('');
      setSuspiciousFlag(false);
      logActivity(`Vault Unlocked (${method})`, 'Success');
  };

  const handleLock = () => {
    setIsLocked(true);
    setView(AppView.DASHBOARD);
    setLoginStep('password');
    logActivity('Vault Locked Manually');
  };

  const handlePanic = () => {
    if (window.confirm("EMERGENCY WIPE: Are you sure you want to PERMANENTLY DELETE all files, notes, logs, and chat history? The vault will be locked.")) {
        setFiles([]);
        setNotes([]);
        setActivityLogs([]);
        setChatMessages([]);
        setIsLocked(true);
        setView(AppView.DASHBOARD);
        setLoginStep('password');
        alert("Emergency Wipe Executed. All local data destroyed.");
    }
  };

  const handleKeyRotation = () => logActivity('Master Key Rotated', 'Success');
  const handleEncryptionChange = (mode: string) => { setEncryptionMode(mode); logActivity(`Encryption Mode Changed to ${mode}`, 'Warning'); };
  
  // Settings: Regenerate Emergency Codes
  const handleRegenerateCodes = () => {
      const newCodes: EmergencyCode[] = [];
      for(let i=0; i<5; i++) {
          const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
          newCodes.push({ code: randomCode, isUsed: false });
      }
      setEmergencyCodes(newCodes);
      logActivity("Emergency Codes Regenerated", "Warning");
  };

  // --- Data Handlers (Passthrough) ---
  const handleUpload = (newFile: VaultFile) => { setFiles(prev => [newFile, ...prev]); logActivity(`File Uploaded: ${newFile.name}`); };
  const handleRenameFile = (fileId: string, newName: string) => { const file = files.find(f => f.id === fileId); if (file) { setFiles(prev => prev.map(f => f.id === fileId ? { ...f, name: newName, updatedAt: new Date() } : f)); logActivity(`File Renamed: ${file.name} -> ${newName}`); } };
  const handleMoveFile = (fileIds: string[], targetFolderId: string | undefined) => { setFiles(prev => prev.map(f => fileIds.includes(f.id) ? { ...f, folderId: targetFolderId, updatedAt: new Date() } : f)); logActivity(`Moved ${fileIds.length} item(s)`); };
  const handleDeleteFile = (fileIds: string[]) => { setFiles(prev => prev.filter(f => !fileIds.includes(f.id))); logActivity(`Deleted ${fileIds.length} item(s)`, 'Warning'); };
  const handleShareFile = (fileIds: string[]) => { setFiles(prev => prev.map(f => fileIds.includes(f.id) ? { ...f, shared: true } : f)); logActivity(`Generated Links for ${fileIds.length} file(s)`); };
  const handleDownloadFile = async (fileIds: string[]) => { /* Simulation logic exists in previous version, kept simple here */ logActivity(`Downloaded ${fileIds.length} files`); };
  const handleAddNote = () => { setNotes(prev => [{ id: Math.random().toString(36), title: 'New Note', contentCiphertext: '', updatedAt: new Date(), tags: ['Draft'] }, ...prev]); logActivity('New Note Created'); };
  const handleUpdateNote = (id: string, u: Partial<VaultNote>) => setNotes(prev => prev.map(n => n.id === id ? { ...n, ...u, updatedAt: new Date() } : n));
  const handleDeleteNote = (id: string) => { setNotes(prev => prev.filter(n => n.id !== id)); logActivity('Note Deleted', 'Warning'); };
  const handleSendMessage = (text: string) => { setChatMessages(prev => [...prev, { role: 'user', text }]); setTimeout(() => setChatMessages(prev => [...prev, { role: 'ai', text: "I can help you draft emails or brainstorm ideas. I cannot see your documents." }]), 1000); };

  if (isLocked) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden relative">
          
          {/* Loading Overlay */}
          {isLoading && (
            <div className="absolute inset-0 bg-white/90 z-50 flex flex-col items-center justify-center backdrop-blur-sm">
               <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
               <p className="text-slate-600 font-medium animate-pulse">
                 Verifying Credentials...
               </p>
            </div>
          )}

          <div className="p-8 text-center">
            {/* Header Icon */}
            <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center shadow-lg mb-6 transition-colors ${loginStep === 'emergency' ? 'bg-rose-600 shadow-rose-200' : 'bg-indigo-600 shadow-indigo-200'}`}>
               {loginStep === 'emergency' ? <Siren className="w-8 h-8 text-white animate-pulse" /> : <Lock className="w-8 h-8 text-white" />}
            </div>
            
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Antor Vault</h1>
            
            {/* Dynamic Status Text */}
            {lockoutTimer > 0 ? (
                 <div className="bg-rose-50 border border-rose-100 rounded-lg p-3 mb-6 animate-[pulse_2s_infinite]">
                    <p className="text-rose-600 font-bold flex items-center justify-center gap-2">
                        <Clock className="w-4 h-4" /> Locked: Retry in {lockoutTimer}s
                    </p>
                 </div>
            ) : suspiciousFlag ? (
                <p className="text-amber-600 text-sm mb-6 flex items-center justify-center gap-2 bg-amber-50 py-2 rounded-lg border border-amber-100">
                    <AlertTriangle className="w-4 h-4" /> Incorrect Attempt Detected
                 </p>
            ) : (
                <p className="text-slate-500 mb-8">
                    {loginStep === 'emergency' ? 'One-Time Emergency Access' : 'Zero-Knowledge Encrypted Storage'}
                </p>
            )}

            {/* --- STEP 1: Password Input (Default) --- */}
            {loginStep === 'password' && (
                <form onSubmit={handlePasswordSubmit} className="space-y-4 text-left animate-[fadeIn_0.3s_ease-out]">
                    <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider ml-1">Master Password</label>
                        <input
                            type="password"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            disabled={lockoutTimer > 0}
                            className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-900"
                            placeholder="••••••••••••"
                            autoFocus
                        />
                    </div>
                    
                    <button type="submit" disabled={lockoutTimer > 0} className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                         <Key className="w-4 h-4" /> Unlock Vault
                    </button>

                    {/* Emergency Access Button */}
                    <div className="pt-4 mt-2 border-t border-slate-100">
                        <button 
                            type="button" 
                            onClick={() => { setLoginStep('emergency'); setInputValue(''); }}
                            className="w-full py-2 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors flex items-center justify-center gap-1"
                        >
                            <Siren className="w-3 h-3" /> Use Emergency Passkey
                        </button>
                    </div>
                </form>
            )}

            {/* --- STEP 2: Emergency Passkey Input --- */}
            {loginStep === 'emergency' && (
                <form onSubmit={handleEmergencyLoginSubmit} className="space-y-4 text-left animate-[fadeIn_0.3s_ease-out]">
                     <div className="text-center mb-6">
                        <p className="text-xs text-slate-500 mt-1">
                            Enter a valid 6-digit emergency passkey. <br/>
                            <span className="text-rose-600 font-semibold">Note: Passkeys are one-time use only.</span>
                        </p>
                     </div>
                    <div>
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value.replace(/[^0-9]/g, ''))}
                            disabled={lockoutTimer > 0}
                            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all text-center text-2xl font-mono tracking-[0.5em] text-slate-900 placeholder-slate-300"
                            placeholder="000000"
                            autoFocus
                        />
                    </div>
                    <button type="submit" disabled={lockoutTimer > 0} className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold transition-all disabled:opacity-50">
                        Verify & Emergency Unlock
                    </button>
                    
                    <button type="button" onClick={() => { setLoginStep('password'); setInputValue(''); }} className="w-full text-sm text-slate-500 hover:text-slate-800 mt-2 text-center flex items-center justify-center gap-1">
                        <ChevronLeft className="w-3 h-3" /> Back to Master Password
                    </button>
                </form>
            )}

            <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> Secure Enclave</span>
                <span>v2.4.1</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Layout currentView={view} onChangeView={setView} onLock={handleLock}>
      {view === AppView.DASHBOARD && <Dashboard files={files} logs={activityLogs} metrics={INITIAL_SECURITY_METRICS} encryptionMode={encryptionMode} />}
      {view === AppView.VAULT && (
        <Vault 
            files={files} 
            onUpload={handleUpload} 
            onRename={handleRenameFile}
            onMove={handleMoveFile}
            onDelete={handleDeleteFile}
            onShare={handleShareFile}
            onDownload={handleDownloadFile}
        />
      )}
      {view === AppView.NOTEPAD && (
        <Notepad 
            notes={notes} 
            onAddNote={handleAddNote} 
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote} 
        />
      )}
      {view === AppView.ACTIVITY && <ActivityLog logs={activityLogs} />}
      {view === AppView.AI_CHAT && <AIChat messages={chatMessages} onSendMessage={handleSendMessage} />}
      {view === AppView.SETTINGS && (
        <Settings 
            metrics={INITIAL_SECURITY_METRICS} 
            onPanic={handlePanic}
            onRotateKeys={handleKeyRotation}
            currentEncryptionMode={encryptionMode}
            onChangeEncryptionMode={handleEncryptionChange}
            emergencyCodes={emergencyCodes}
            onRegenerateCodes={handleRegenerateCodes}
        />
      )}
    </Layout>
  );
};

export default App;