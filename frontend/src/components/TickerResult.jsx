import React, { useState } from 'react';

const TickerResults = () => {
  // State to track which tab is currently active
  const [activeTab, setActiveTab] = useState('matched'); // 'matched' | 'unmatched'

  // Data arrays
  const matchedData = [
    { ticker: 'MTX', records: 3 },
    { ticker: 'INTC', records: 10 },
    { ticker: 'AMH', records: 2 },
    { ticker: 'APHORE', records: 6 },
    { ticker: 'APLE', records: 2 },
  ];

  const unmatchedData = []; // Empty to match the "0" unmatched records count

  // Determine which data to show based on the active tab
  const displayData = activeTab === 'matched' ? matchedData : unmatchedData;

  return (
    // min-h-screen and flex-col to make it fill the viewport
    <div className="min-h-screen bg-[#f0f2f5] font-sans p-4 md:p-6 flex flex-col">
      
      {/* Results Container - flex-1 allows it to grow and fill available screen height */}
      <div className="bg-[#e9ecef] rounded-md shadow-sm border border-gray-200 flex-1 flex flex-col overflow-hidden w-full">
        
        {/* Title Bar */}
        <div className="bg-[#d71e28] text-white px-4 py-3 flex items-center shrink-0">
          {/* Bar Chart Icon */}
          <svg className="w-5 h-5 mr-3" fill="currentColor" viewBox="0 0 24 24">
            <path d="M4 9h4v11H4zM10 4h4v16h-4zM16 12h4v8h-4z" />
          </svg>
          <h1 className="font-semibold text-lg">Search Results - Ticker(s)</h1>
        </div>

        <div className="p-6 flex flex-col flex-1">
          {/* Interactive Summary Metrics / Tabs */}
          <div className="flex justify-around sm:justify-between items-center px-4 sm:px-12 lg:px-32 mb-2 shrink-0">
            
            {/* Matched Tickers Button */}
            <button 
              onClick={() => setActiveTab('matched')}
              className={`flex items-center space-x-3 pb-1 border-b-2 transition-all duration-200 ${
                activeTab === 'matched' ? 'border-[#d71e28] opacity-100' : 'border-transparent opacity-60 hover:opacity-80'
              }`}
            >
              <span className="text-gray-900 font-medium">Matched Ticker(s)</span>
              <span className="bg-[#28a745] text-white px-3 py-0.5 rounded-full text-xs font-bold shadow-sm">
                15
              </span>
            </button>

            {/* Unmatched Records Button */}
            <button 
              onClick={() => setActiveTab('unmatched')}
              className={`flex items-center space-x-3 pb-1 border-b-2 transition-all duration-200 ${
                activeTab === 'unmatched' ? 'border-[#d71e28] opacity-100' : 'border-transparent opacity-60 hover:opacity-80'
              }`}
            >
              <div className="flex items-center text-gray-900 font-medium">
                {/* Red X Icon */}
                <svg className="w-5 h-5 text-[#d71e28] mr-1.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                Unmatched Records
              </div>
              <span className="bg-[#d71e28] text-white px-3 py-0.5 rounded-full text-xs font-bold shadow-sm">
                0
              </span>
            </button>
          </div>

          {/* Divider Line */}
          <div className="px-4 sm:px-8 lg:px-24 mb-6 shrink-0">
            <hr className="border-t border-gray-300" />
          </div>

          {/* List Items / Content Area */}
          <div className="space-y-3 px-2 sm:px-8 lg:px-16 flex-1 overflow-y-auto">
            {displayData.length > 0 ? (
              displayData.map((item, index) => (
                <div 
                  key={index}
                  className="bg-[#254d7e] hover:bg-[#1f426d] transition-colors duration-150 cursor-pointer text-white px-5 py-3 rounded-md flex justify-between items-center shadow-sm w-full"
                >
                  <div className="flex items-center font-medium">
                    {/* Line Chart Icon */}
                    <svg className="w-5 h-5 mr-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13l4-4 4 4 8-8m0 0v5m0-5h-5" />
                    </svg>
                    Ticker:- {item.ticker} - {item.records} record(s)
                  </div>
                  {/* Right Chevron */}
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              ))
            ) : (
              /* Empty State UI */
              <div className="flex flex-col items-center justify-center py-24 text-gray-500 h-full">
                <svg className="w-16 h-16 mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-xl font-medium mb-1">No records found</p>
                <p className="text-sm">There are currently 0 {activeTab} records to display.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center mt-4 text-gray-500 text-sm shrink-0">
        © 2026 CUSIP Search POC
      </div>
    </div>
  );
};

export default TickerResults;