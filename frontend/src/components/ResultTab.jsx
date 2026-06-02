import React from 'react';

export default function ResultTab({ results }) {
  if (!results) return null;

  return (
    <div className="max-w-4xl border-t-2 border-gray-200 pt-8 animate-in fade-in duration-300">
      <h2 className="text-2xl font-bold tracking-tight mb-2 text-gray-900">Extraction Results</h2>
      <p className="text-sm text-gray-500 mb-6">Results from: {results.subject}</p>
      
      <div className="grid grid-cols-2 gap-8">
        {/* Organizations List */}
        <div className="border-2 border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-b-2 border-blue-200 p-4 font-bold text-sm uppercase tracking-wider text-blue-900">
            🏢 Organizations Found
          </div>
          <ul className="p-5 space-y-3">
            {results.orgs && results.orgs.length > 0 ? (
              results.orgs.map((org, idx) => (
                <li key={idx} className="flex items-center gap-3 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                  <span className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full"></span>
                  <span className="text-gray-900 font-medium">{org}</span>
                </li>
              ))
            ) : (
              <li className="text-gray-500 italic">No organizations found</li>
            )}
          </ul>
        </div>

        {/* Tickers List */}
        <div className="border-2 border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
          <div className="bg-gradient-to-r from-green-50 to-green-100 border-b-2 border-green-200 p-4 font-bold text-sm uppercase tracking-wider text-green-900">
            📈 Tickers Found
          </div>
          <ul className="p-5 space-y-3">
            {results.tickers && results.tickers.length > 0 ? (
              results.tickers.map((ticker, idx) => (
                <li key={idx} className="flex items-center gap-3 p-2 rounded-lg hover:bg-green-50 transition-colors">
                  <span className="flex-shrink-0 w-2 h-2 bg-green-600 rounded-full"></span>
                  <span className="text-gray-900 font-mono font-bold text-lg">{ticker}</span>
                </li>
              ))
            ) : (
              <li className="text-gray-500 italic">No tickers found</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}