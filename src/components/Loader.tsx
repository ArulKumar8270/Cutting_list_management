import React from 'react';

interface Props {
  size?: 'small' | 'large';
}

export const Loader: React.FC<Props> = ({ size = 'small' }) => {
  const sizeClass = size === 'small' ? 'h-5 w-5' : 'h-8 w-8';
  
  return (
    <div className="flex justify-center items-center">
      <div className={`${sizeClass} animate-spin rounded-full border-2 border-gray-300 border-t-indigo-600`} />
    </div>
  );
};