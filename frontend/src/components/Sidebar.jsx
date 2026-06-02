import React from 'react';

export default function Sidebar({ history, currentUser, selectedHistory, onSelectHistory }) {
  return (
    <aside className="w-80 border-r border-gray-200 bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col h-full shadow-sm">
      <div className="p-5 border-b-2 border-gray-200 bg-white rounded-b-lg">
        <h3 className="font-bold text-sm uppercase tracking-wider text-gray-700">📧 Extraction History</h3>
        <p className="text-xs text-gray-500 mt-1">Click on an entry to view details</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {history.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p className="text-sm">No recent activity.</p>
            <p className="text-xs mt-2">Extract emails to see them here</p>
          </div>
        ) : (
          history.map((log) => (
            <button
              key={log.id}
              onClick={() => onSelectHistory(log)}
              className={`w-full p-4 text-left rounded-xl transition-all cursor-pointer border-2 ${
                selectedHistory?.id === log.id
                  ? 'bg-blue-100 border-blue-500 shadow-md'
                  : 'bg-white border-gray-200 hover:border-gray-400 hover:shadow-sm'
              }`}
            >
              <div className="font-semibold text-sm truncate text-gray-900 pr-2">
                {log.subject}
              </div>
              <div className="text-xs text-gray-600 mt-2 flex items-center justify-between">
                <span className="font-medium">{log.user}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  log.source === 'File' 
                    ? 'bg-orange-100 text-orange-700' 
                    : 'bg-purple-100 text-purple-700'
                }`}>
                  {log.source}
                </span>
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {log.timestamp}
              </div>
              {selectedHistory?.id === log.id && (
                <div className="mt-3 pt-3 border-t border-blue-200 text-xs">
                  <p className="text-blue-600 font-semibold">✓ Selected</p>
                </div>
              )}
            </button>
          ))
        )}
      </div>
    </aside>
  );
}