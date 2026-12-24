import React from 'react';

interface Props {
  drawings: string[];
  onDrawingClick: (url: string) => void;
}

export const ProjectDrawings: React.FC<Props> = ({ drawings, onDrawingClick }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {drawings.map((drawing, index) => (
        <div 
          key={index} 
          className="cursor-pointer hover:opacity-80 transition-opacity"
          onClick={() => onDrawingClick(drawing)}
        >
          <img 
            src={drawing} 
            alt={`Drawing ${index + 1}`} 
            className="w-full h-48 object-cover rounded-lg shadow-md"
          />
        </div>
      ))}
    </div>
  );
}