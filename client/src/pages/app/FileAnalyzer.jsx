import { useState, useRef } from 'react';
import { aiAPI } from '../../services/api';
import GlassCard from '../../components/ui/GlassCard';
import NeonButton from '../../components/ui/NeonButton';
import { FileUp, File, Settings, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function FileAnalyzer() {
  const [file, setFile] = useState(null);
  const [action, setAction] = useState('summarize');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [documentText, setDocumentText] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setDocumentText('');
      setDocumentName('');
      setChatMessages([]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('action', action);
    if (action === 'question') {
      formData.append('question', question);
    }

    try {
      const { data } = await aiAPI.analyzeFile(formData);
      setResult(data.analysis);
      // Keep the extracted text so follow-up questions chat with this document.
      setDocumentText(data.file?.extractedText || '');
      setDocumentName(data.file?.fileName || file.name);
      setChatMessages([]);
    } catch (err) {
      setResult(err.response?.data?.message || 'Error analyzing file');
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentChat = async () => {
    const q = chatInput.trim();
    if (!q || !documentText || chatLoading) return;
    setChatInput('');
    setChatLoading(true);
    setChatMessages((m) => [...m, { role: 'user', content: q }]);
    try {
      const { data } = await aiAPI.documentChat({
        question: q,
        documentText,
        history: chatMessages.slice(-6).map(({ role, content }) => ({ role, content })),
      });
      setChatMessages((m) => [...m, { role: 'assistant', content: data.reply, ms: data.ms }]);
    } catch (err) {
      const timedOut = err.code === 'ECONNABORTED' || err.response?.status === 504;
      setChatMessages((m) => [...m, {
        role: 'assistant',
        content: err.response?.data?.message
          || (timedOut ? 'The answer took too long. Please try again.' : 'Document chat is not available right now. Please try again shortly.'),
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center space-x-3 mb-8">
        <FileUp className="w-8 h-8 text-neon-purple" />
        <h1 className="text-3xl font-bold">Document Analyzer</h1>
      </div>

      <GlassCard className="p-6">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Left Column: Controls */}
          <div className="space-y-6">
            <div 
              className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center hover:border-neon-purple/50 transition-colors cursor-pointer bg-primary/30"
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.txt,.md,.json"
              />
              <File className="w-12 h-12 mx-auto mb-4 text-muted" />
              {file ? (
                <div>
                  <p className="text-white font-medium truncate">{file.name}</p>
                  <p className="text-xs text-muted mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              ) : (
                <>
                  <p className="text-white font-medium mb-1">Click to upload a document</p>
                  <p className="text-xs text-muted">Supports PDF, DOCX, TXT, MD (Max 10MB)</p>
                </>
              )}
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-muted">Analysis Type</label>
              <div className="grid grid-cols-2 gap-3">
                {['summarize', 'notes', 'question'].map((opt) => (
                  <div
                    key={opt}
                    onClick={() => setAction(opt)}
                    className={`p-3 rounded-lg border text-center cursor-pointer transition-all ${
                      action === opt 
                        ? 'bg-neon-purple/20 border-neon-purple text-white' 
                        : 'bg-primary/50 border-white/10 text-muted hover:border-white/30'
                    }`}
                  >
                    <span className="capitalize">{opt}</span>
                  </div>
                ))}
              </div>
            </div>

            {action === 'question' && (
              <div>
                <label className="block text-sm font-medium text-muted mb-2">Your Question</label>
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="input-neon"
                  placeholder="What is this document about?"
                />
              </div>
            )}

            <NeonButton 
              variant="primary" 
              className="w-full justify-center" 
              onClick={handleAnalyze}
              disabled={!file || loading || (action === 'question' && !question)}
            >
              {loading ? (
                'Analyzing Document...'
              ) : (
                <>
                  <Settings className="w-5 h-5 mr-2" /> Start Analysis
                </>
              )}
            </NeonButton>
          </div>

          {/* Right Column: Results */}
          <div className="bg-primary/30 border border-white/10 rounded-xl p-6 h-[500px] flex flex-col">
            <h2 className="text-lg font-medium mb-4 text-neon-purple border-b border-white/10 pb-2">
              Results
            </h2>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {result ? (
                <div className="prose prose-invert max-w-none text-sm">
                  <ReactMarkdown>{result}</ReactMarkdown>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-muted opacity-50">
                  Select a file and click analyze to see results here.
                </div>
              )}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Document chat: ask follow-up questions about the analyzed document */}
      <GlassCard className="p-6">
        <h2 className="text-lg font-medium mb-1 text-neon-purple">Chat with this document</h2>
        <p className="text-xs text-muted mb-4">
          {documentText
            ? `Answers come from the extracted text of ${documentName || 'your document'}.`
            : 'Analyze a document above first, then ask questions about it here.'}
        </p>
        <div className="space-y-3 max-h-80 overflow-y-auto custom-scrollbar mb-4">
          {chatMessages.length === 0 && (
            <p className="text-sm text-muted opacity-70">Example: "What are the main points of this document?"</p>
          )}
          {chatMessages.map((m, i) => (
            <div
              key={i}
              className={`rounded-xl p-4 text-sm ${m.role === 'user' ? 'bg-neon-purple/15 border border-neon-purple/30 ml-8' : 'bg-primary/40 border border-white/10 mr-8'}`}
            >
              {m.role === 'assistant' ? (
                <div className="prose prose-invert max-w-none text-sm">
                  <ReactMarkdown>{m.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{m.content}</p>
              )}
              {m.role === 'assistant' && typeof m.ms === 'number' && (
                <span className="mt-2 block text-[11px] font-mono text-muted">Answered in {(m.ms / 1000).toFixed(1)}s</span>
              )}
            </div>
          ))}
          {chatLoading && <p className="text-sm text-muted">Reading your document…</p>}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleDocumentChat()}
            className="input-neon flex-1"
            placeholder={documentText ? 'Ask a question about this document…' : 'Analyze a document first'}
            disabled={!documentText || chatLoading}
          />
          <NeonButton
            variant="primary"
            onClick={handleDocumentChat}
            disabled={!documentText || !chatInput.trim() || chatLoading}
          >
            <Send className="w-4 h-4 mr-2" /> Ask
          </NeonButton>
        </div>
      </GlassCard>
    </div>
  );
}
