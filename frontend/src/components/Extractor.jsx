import React, { useState } from 'react';
import api from '../services/api';
import TickerResults from './TickerResult';
export default function Extractor({ currentUser, setHistory, setResults }) {
  const [mailContent, setMailContent] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) setFile(droppedFile);
  };

  const handleExtract = async () => {
    if (!file && !mailContent.trim()) {
      setError('Please upload a file or paste email content');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let response;
      
      if (file) {
        response = await api.extract(file, true);
      } else {
        response = await api.extract(mailContent, false);
      }

      // Format the response for display
      const historyItem = {
        id: Date.now(),
        user: currentUser.name,
        subject: file ? file.name : 'Manual Paste Input',
        timestamp: new Date().toLocaleTimeString(),
        email: currentUser.username,
        source: file ? 'File' : 'Paste',
        fileName: file ? file.name : null,
        sender: response.sender,
        receiver: response.receiver,
        signature: response.signature,
        orgs: response.orgs || [],
        tickers: response.tickers || [],
        extractedAt: new Date().toLocaleString()
      };

      // Set results for display
      setResults(historyItem);

      // Update history
      setHistory(prev => [historyItem, ...prev]);

      // Clear inputs after extraction
      setFile(null);
      setMailContent('');
    } catch (err) {
      setError(err.message || 'Extraction failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const clearFile = () => setFile(null);
  const clearPaste = () => setMailContent('');

  return (
    <div className="w-full flex flex-col items-center space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Input Source</h2>
      
      {error && (
        <div className="w-full max-w-4xl p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}
      
      <div className="grid grid-cols-2 gap-6 w-full max-w-4xl">
        {/* Drop Zone */}
        <div 
          onDragOver={(e) => e.preventDefault()} 
          onDrop={handleDrop}
          className="border-2 border-dashed border-gray-300 p-8 flex flex-col items-center justify-center text-gray-500 hover:border-black transition-colors bg-gray-50 min-h-[200px] rounded-2xl relative"
        >
          {file ? (
            <>
              <p className="font-bold text-black text-center pr-8">{file.name}</p>
              <button
                onClick={clearFile}
                className="absolute top-3 right-3 bg-red-500 hover:bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center transition-all hover:scale-110 shadow-md"
                title="Clear file"
              >
                ×
              </button>
            </>
          ) : (
            <>
              <p className="font-medium">Drag & Drop Outlook Mail</p>
              <p className="text-xs mt-1">.eml or .msg format</p>
            </>
          )}
          <input 
            type="file" 
            onChange={(e) => setFile(e.target.files[0])} 
            className="mt-4 text-sm" 
          />
        </div>

        {/* Paste Zone */}
        <div className="relative">
          <textarea 
            placeholder="Or paste raw email text here..."
            className="w-full p-4 border border-gray-300 focus:outline-none focus:border-black resize-none min-h-[200px] rounded-2xl"
            value={mailContent}
            onChange={(e) => setMailContent(e.target.value)}
          />
          {mailContent && (
            <button
              onClick={clearPaste}
              className="absolute top-3 right-3 bg-red-500 hover:bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center transition-all hover:scale-110 shadow-md"
              title="Clear text"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-4">
        <button 
          onClick={handleExtract}
          disabled={loading}
          className="px-8 py-3 bg-black text-white font-semibold rounded-full hover:bg-gray-800 transition-all hover:shadow-lg active:scale-95 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? 'Extracting...' : 'Run Extraction'}
        </button>
      </div>
      <TickerResults></TickerResults>
    </div>
  );
}