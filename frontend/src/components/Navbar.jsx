import { useNavigate } from 'react-router-dom';

const Navbar = ({ currentUser, onLogout }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/sign-on');
  };

  return (
    <header className="w-full font-sans sticky top-0 z-50 bg-white shadow-md">
      <div className="bg-gradient-to-r from-[#d71e28] to-[#c91a20] text-white px-6 py-5 flex flex-wrap justify-between items-center border-b-4 border-[#ffcc00]">
        <div className="flex items-center">
          <h1 className="text-3xl font-serif font-bold tracking-wider hover:opacity-90 transition-opacity cursor-pointer">
            EXTRACTION TOOL
          </h1>
        </div>
        
        <div className="flex items-center space-x-6 text-sm mt-4 sm:mt-0">
          {/* User Info and Logout */}
          {currentUser && (
            <div className="flex items-center gap-6">
              <div className="flex flex-col text-right">
                <span className="font-semibold text-lg">{currentUser.name}</span>
                <span className="text-xs opacity-90">{currentUser.username}</span>
              </div>
              <div className="h-10 w-10 rounded-full bg-white/20 border-2 border-white flex items-center justify-center">
                <span className="text-sm font-bold">{currentUser.name.charAt(0).toUpperCase()}</span>
              </div>
              <button 
                onClick={handleLogout}
                className="bg-white text-[#d71e28] px-6 py-2 rounded-full font-bold text-sm hover:bg-gray-100 transition-all hover:shadow-lg active:scale-95"
              >
                Sign Off
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;