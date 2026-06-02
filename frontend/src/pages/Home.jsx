import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import Extractor from '../components/Extractor';
import ResultTab from '../components/ResultTab';
import api from '../services/api';

export default function Home({ currentUser }) {
  const [history, setHistory] = useState([]);
  const [results, setResults] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedHistory, setSelectedHistory] = useState(null);

  // Fetch history on component mount
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await api.getHistory();
        setHistory(data);
      } catch (error) {
        console.error('Failed to fetch history:', error);
      }
    };

    fetchHistory();
  }, []);

  const handleSelectHistory = (historyItem) => {
    setSelectedHistory(selectedHistory?.id === historyItem.id ? null : historyItem);
  };

  return (
    <div className="flex flex-col h-screen bg-white">
      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar with smooth sliding animation */}
        <div 
          className="transition-all duration-300 ease-in-out overflow-hidden"
          style={{
            width: sidebarOpen ? '20rem' : '0px',
          }}
        >
          <Sidebar 
            history={history} 
            currentUser={currentUser}
            selectedHistory={selectedHistory}
            onSelectHistory={handleSelectHistory}
          />
        </div>

        {/* Toggle Button - positioned at the edge - FIXED so it doesn't scroll */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="fixed top-1/2 transform -translate-y-1/2 z-50 bg-[#b3adad57] text-white p-2.5 rounded-r-full hover:bg-gray-800 transition-all hover:scale-110 shadow-lg"
          style={{
            left: sidebarOpen ? '320px' : '0px',
            transition: 'left 0.3s ease-in-out'
          }}
          title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        >
          {sidebarOpen ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          )}
        </button>
        
        <main className="flex-1 overflow-y-auto flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-8 pb-4 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900">Extraction Tool</h1>
          </div>

          {/* Content */}
          <div className="flex-1 p-8 pt-6 overflow-y-auto flex flex-col gap-8 items-center justify-start">
            
            {/* Selected History Details */}
            {selectedHistory && (
              <div className="p-6 bg-blue-50 border-l-4 border-blue-500 rounded-lg shadow-sm w-full max-w-4xl">
                <h3 className="font-bold text-lg mb-4 text-blue-900">Extraction Details</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 font-semibold">Subject/File</p>
                    <p className="text-gray-900 mt-1">{selectedHistory.subject}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-semibold">User Email</p>
                    <p className="text-gray-900 mt-1">{selectedHistory.email}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-semibold">Source</p>
                    <p className="text-gray-900 mt-1">{selectedHistory.source}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-semibold">Timestamp</p>
                    <p className="text-gray-900 mt-1">{selectedHistory.timestamp}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-semibold">Sender</p>
                    <p className="text-gray-900 mt-1">{selectedHistory.sender}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-semibold">Receiver</p>
                    <p className="text-gray-900 mt-1">{selectedHistory.receiver}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-gray-600 font-semibold">Organizations Extracted</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedHistory.orgs?.length > 0 ? (
                        selectedHistory.orgs.map((org, idx) => (
                          <span key={idx} className="px-3 py-1 bg-blue-200 text-blue-900 rounded-full text-xs font-semibold">
                            {org}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-500 text-xs">No organizations found</span>
                      )}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <p className="text-gray-600 font-semibold">Tickers Extracted</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedHistory.tickers?.length > 0 ? (
                        selectedHistory.tickers.map((ticker, idx) => (
                          <span key={idx} className="px-3 py-1 bg-green-200 text-green-900 rounded-full text-xs font-mono font-semibold">
                            {ticker}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-500 text-xs">No tickers found</span>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Close Button restored properly inside the JSX tree */}
                <button
                  onClick={() => setSelectedHistory(null)}
                  className="mt-6 text-sm text-blue-600 hover:text-blue-800 font-semibold underline"
                >
                  Close Details
                </button>
              </div>
            )}

            {/* Extractor Component */}
            <Extractor 
              currentUser={currentUser}
              setHistory={setHistory}
              setResults={setResults}
            />

            {/* Results Tab */}
            {results && (
              <ResultTab results={results} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}