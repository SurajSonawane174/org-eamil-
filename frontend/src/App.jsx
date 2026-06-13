import React, { useState } from 'react';

const TickerResults = () => {
  const [activeTab, setActiveTab] = useState('matched');
  const [expandedRow, setExpandedRow] = useState(null);
  
  // State to manage the currently selected deal for the modal
  const [selectedDeal, setSelectedDeal] = useState(null);

  const matchedData = [
    { 
      ticker: 'MTX', 
      records: 3,
      details: [
        { 
          projectId: '300368', 
          date: '2026-03-12', 
          source: 'Bloomberg', 
          type: 'Restriction', 
          status: 'Active',
          projectName: 'Minos',
          ticker: 'MTX',
          company: 'Minerals Technologies Inc',
          dealStatus: 'Preliminary',
          dealId: '141654501',
          dealNotes: 'MZM pv hoxpylmoyws kx m Ni Ykgysyyrgn gn f $575RY NU Yjbm Wiygxetz ltb Onanjmil Besjbcznqefc Yst. MJJ: Hmzb gbvysbiadoc mp Tpeekgbod YRH.'
        },
        { 
          projectId: '302685', 
          date: '2026-04-19', 
          source: 'Reuters', 
          type: 'Watchlist', 
          status: 'Pending',
          projectName: 'Eclipse 2024',
          ticker: 'MTX',
          company: 'Minerals Technologies Inc',
          dealStatus: 'Active',
          dealId: '141654502',
          dealNotes: 'Standard review notes for Eclipse 2024 pending compliance approval.'
        },
        { 
          projectId: '314053', 
          date: '2026-05-01', 
          source: 'Internal', 
          type: 'Barrier', 
          status: 'Active',
          projectName: 'Buaxite',
          ticker: 'MTX',
          company: 'Minerals Technologies Inc',
          dealStatus: 'Closed',
          dealId: '141654503',
          dealNotes: 'Barrier initiated for Buaxite due to Q2 internal audits.'
        },
      ]
    },
    { 
      ticker: 'INTC', 
      records: 10,
      details: [
        { 
          projectId: '401122', 
          date: '2026-01-10', 
          source: 'Bloomberg', 
          type: 'Restriction', 
          status: 'Active',
          projectName: 'Silicon Alpha',
          ticker: 'INTC',
          company: 'Intel Corp',
          dealStatus: 'Preliminary',
          dealId: '20019288',
          dealNotes: 'Executive restriction notes.'
        }
      ]
    },
    { ticker: 'AMH', records: 2, details: [] },
    { ticker: 'APHORE', records: 6, details: [] },
    { ticker: 'APLE', records: 2, details: [] },
  ];

  const unmatchedData = []; 
  const displayData = activeTab === 'matched' ? matchedData : unmatchedData;

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setExpandedRow(null); 
  };

  const toggleRow = (index) => {
    setExpandedRow(expandedRow === index ? null : index);
  };

  const openModal = (deal) => {
    setSelectedDeal(deal);
  };

  const closeModal = () => {
    setSelectedDeal(null);
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] font-sans p-4 md:p-6 flex flex-col transition-all duration-300 relative">
      
      {/* Main App Container */}
      <div className="bg-[#e9ecef] rounded-md shadow-sm border border-gray-200 flex-1 flex flex-col overflow-hidden w-full">
        
        {/* Title Bar */}
        <div className="bg-[#d71e28] text-white px-4 py-3 flex items-center shrink-0">
          <svg className="w-5 h-5 mr-3" fill="currentColor" viewBox="0 0 24 24">
            <path d="M4 9h4v11H4zM10 4h4v16h-4zM16 12h4v8h-4z" />
          </svg>
          <h1 className="font-semibold text-lg">Search Results - Ticker(s)</h1>
        </div>

        <div className="p-6 flex flex-col flex-1">
          {/* Tabs */}
          <div className="flex justify-around sm:justify-between items-center px-4 sm:px-12 lg:px-32 mb-2 shrink-0">
            <button 
              onClick={() => handleTabChange('matched')}
              className={`flex items-center space-x-3 pb-1 border-b-2 transition-all duration-300 transform active:scale-95 ${
                activeTab === 'matched' ? 'border-[#d71e28] opacity-100 font-bold' : 'border-transparent opacity-60 hover:opacity-90'
              }`}
            >
              <span className="text-gray-900 font-medium">Matched Ticker(s)</span>
              <span className="bg-[#28a745] text-white px-3 py-0.5 rounded-full text-xs font-bold shadow-sm">15</span>
            </button>

            <button 
              onClick={() => handleTabChange('unmatched')}
              className={`flex items-center space-x-3 pb-1 border-b-2 transition-all duration-300 transform active:scale-95 ${
                activeTab === 'unmatched' ? 'border-[#d71e28] opacity-100 font-bold' : 'border-transparent opacity-60 hover:opacity-90'
              }`}
            >
              <div className="flex items-center text-gray-900 font-medium">
                <svg className="w-5 h-5 text-[#d71e28] mr-1.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                Unmatched Records
              </div>
              <span className="bg-[#d71e28] text-white px-3 py-0.5 rounded-full text-xs font-bold shadow-sm">0</span>
            </button>
          </div>

          <div className="px-4 sm:px-8 lg:px-24 mb-6 shrink-0">
            <hr className="border-t border-gray-300" />
          </div>

          {/* List Area */}
          <div className="px-2 sm:px-8 lg:px-16 flex-1 overflow-y-auto">
            
            <div className={`transition-all duration-500 transform ${activeTab === 'matched' ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 hidden'}`}>
              {activeTab === 'matched' && displayData.map((item, index) => {
                const isExpanded = expandedRow === index;
                return (
                  <div key={index} className="mb-3 rounded-md overflow-hidden shadow-sm border border-gray-200 bg-white transition-all duration-200 hover:shadow-md">
                    
                    {/* Main Ticker Accordion Header - Original Blue Colors Restored */}
                    <div 
                      onClick={() => toggleRow(index)}
                      className="bg-[#254d7e] hover:bg-[#1f426d] transition-colors duration-150 cursor-pointer text-white px-5 py-3.5 flex justify-between items-center"
                    >
                      <div className="flex items-center font-medium select-none">
                        <svg className="w-5 h-5 mr-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13l4-4 4 4 8-8m0 0v5m0-5h-5" />
                        </svg>
                        Ticker:- {item.ticker} - {item.records} record(s)
                      </div>
                      <svg 
                        className={`w-5 h-5 text-white transition-transform duration-300 transform ${isExpanded ? 'rotate-90' : 'rotate-0'}`} 
                        fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>

                    {/* Table Drawer */}
                    <div 
                      className="transition-all duration-300 ease-in-out overflow-hidden"
                      style={{ maxHeight: isExpanded ? '1000px' : '0px' }}
                    >
                      <div className="p-4 bg-gray-50 border-t border-gray-200 overflow-x-auto">
                        {item.details && item.details.length > 0 ? (
                          <table className="min-w-full bg-white text-sm text-left rounded-md border-collapse border border-gray-200 shadow-sm">
                            <thead className="bg-[#f1f3f5] text-gray-700 font-semibold uppercase text-xs border-b border-gray-200">
                              <tr>
                                <th className="py-3 px-4">Project ID</th>
                                <th className="py-3 px-4">Date</th>
                                <th className="py-3 px-4">Source Feed</th>
                                <th className="py-3 px-4">Restriction Type</th>
                                <th className="py-3 px-4">Status</th>
                              </tr>
                            </thead>
                            <tbody className="text-gray-600">
                              {item.details.map((detail, dIdx) => (
                                <tr 
                                  key={dIdx}
                                  onClick={() => openModal(detail)}
                                  className="cursor-pointer hover:bg-gray-100 transition-colors duration-150 border-b border-gray-100 odd:bg-white even:bg-gray-50/70"
                                >
                                  <td className="py-3 px-4 font-mono text-sm">
                                    <div className="flex items-center">
                                      <svg className="w-4 h-4 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                      </svg>
                                      <a 
                                        href={`#project/${detail.projectId}`}
                                        onClick={(e) => {
                                          e.stopPropagation(); // Allows clicking ID without opening modal if needed later
                                          openModal(detail); 
                                        }} 
                                        className="text-blue-600 hover:text-blue-800 font-bold hover:underline underline-offset-2"
                                      >
                                        {detail.projectId}
                                      </a>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">{detail.date}</td>
                                  <td className="py-3 px-4">{detail.source}</td>
                                  <td className="py-3 px-4">
                                    <span className="px-2 py-0.5 bg-gray-100 border border-gray-200 rounded text-xs font-medium">
                                      {detail.type}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                                      detail.status === 'Active' ? 'bg-green-100 text-green-800 border border-green-200' :
                                      detail.status === 'Pending' ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' : 
                                      'bg-gray-100 text-gray-700 border border-gray-200'
                                    }`}>
                                      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                        detail.status === 'Active' ? 'bg-green-500' :
                                        detail.status === 'Pending' ? 'bg-yellow-500' : 'bg-gray-500'
                                      }`}></span>
                                      {detail.status}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div className="text-center py-6 text-gray-500">
                            No detailed records available for this ticker.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Unmatched State */}
            <div className={`transition-all duration-500 transform h-full ${activeTab === 'unmatched' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4 hidden'}`}>
              {activeTab === 'unmatched' && (
                <div className="flex flex-col items-center justify-center py-24 text-gray-500 h-full">
                  <svg className="w-16 h-16 mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-xl font-medium mb-1">No records found</p>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      <div className="text-center mt-4 text-gray-500 text-sm shrink-0">
        © 2026 CUSIP Search POC
      </div>

      {/* --- MODAL OVERLAY --- */}
      {selectedDeal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center p-4 backdrop-blur-sm transition-opacity">
          
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-fadeInScale">
            
            {/* Modal Header */}
            <div className="bg-[#202b46] text-white px-6 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center space-x-3">
                <div className="bg-white text-[#202b46] rounded-full w-6 h-6 flex items-center justify-center font-bold text-sm">
                  i
                </div>
                <h2 className="text-lg font-semibold tracking-wide">Deal Details</h2>
              </div>
              <button 
                onClick={closeModal}
                className="text-gray-300 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 overflow-y-auto flex-1">
              
              {/* Info Grid */}
              <div className="grid grid-cols-[130px_1fr] gap-y-4 text-sm mb-8">
                <div className="text-gray-500 font-medium tracking-wider text-xs mt-0.5">PROJECT NAME</div>
                <div className="text-gray-900 font-medium">{selectedDeal.projectName}</div>

                <div className="text-gray-500 font-medium tracking-wider text-xs mt-0.5">TICKER</div>
                <div className="text-gray-900 font-medium">{selectedDeal.ticker}</div>

                <div className="text-gray-500 font-medium tracking-wider text-xs mt-0.5">COMPANY</div>
                <div className="text-gray-900 font-medium">{selectedDeal.company}</div>

                <div className="text-gray-500 font-medium tracking-wider text-xs mt-1">DEAL STATUS</div>
                <div>
                  <span className="bg-blue-50 text-blue-800 border border-blue-200 px-3 py-1 rounded-full text-xs font-semibold">
                    {selectedDeal.dealStatus}
                  </span>
                </div>
              </div>

              {/* Deal Notes Section */}
              <div className="mb-8">
                <div className="flex items-center text-gray-800 font-semibold mb-3">
                  <svg className="w-5 h-5 mr-2 text-[#202b46]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Deal Notes
                </div>
                <div className="text-gray-700 text-sm leading-relaxed bg-gray-50 p-4 rounded-md border border-gray-100">
                  {selectedDeal.dealNotes}
                </div>
              </div>

              {/* Last Updated Comment Accordion */}
              <div className="border-t border-gray-200 pt-4 cursor-pointer flex justify-between items-center group">
                <div className="flex items-center text-blue-900 font-medium">
                  <svg className="w-5 h-5 mr-2 text-blue-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Last Updated Comment
                </div>
                <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-[#f8f9fa] border-t border-gray-200 px-6 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center text-gray-500 text-xs font-medium space-x-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                </svg>
                <span>Project ID: {selectedDeal.projectId} | Deal ID: {selectedDeal.dealId}</span>
              </div>
              <button 
                onClick={closeModal}
                className="bg-[#c22439] hover:bg-[#a01c2e] transition-colors text-white px-6 py-2 rounded-md font-medium text-sm shadow-sm"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}
      
      <style>{`
        @keyframes fadeInScale {
          0% { opacity: 0; transform: scale(0.95); }
          100% { opacity: 1; transform: scale(1); }
        }
        .animate-fadeInScale {
          animation: fadeInScale 0.2s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default TickerResults;