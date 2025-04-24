
import React from 'react';

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white">
      <img 
        src="/lovable-uploads/6fcd8360-bc4f-4a24-9769-f7a20cfbe984.png" 
        alt="Logo" 
        className="w-64 h-64 mb-8 animate-pulse"
      />
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4 text-red-500">Welcome to Your Application</h1>
        <p className="text-xl text-gray-300">Powered by an epic logo</p>
      </div>
    </div>
  );
};

export default Index;
