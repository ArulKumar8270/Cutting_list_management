import React from 'react';
import { CuttingList } from '../types';

interface Props {
  list: CuttingList;
}

export const CuttingListTable: React.FC<Props> = ({ list }) => {
  return (
    <div className="overflow-x-auto">
      <div className="text-xl font-bold mb-4">#{list.sectionNumber}</div>
      <table className="min-w-full bg-white border border-gray-300">
        <thead>
          <tr className="bg-gray-100">
            <th className="border p-2">S NO</th>
            <th className="border p-2">PART NAME</th>
            <th className="border p-2">WIDTH</th>
            <th className="border p-2">HEIGHT</th>
            <th className="border p-2">QUANTITY</th>
            <th className="border p-2">THICKNESS</th>
            <th className="border p-2">ADDITIONAL</th>
          </tr>
        </thead>
        <tbody>
          {list.items.map((item) => (
            <tr key={item.serialNo}>
              <td className="border p-2 text-center">{item.serialNo}</td>
              <td className="border p-2">{item.partName}</td>
              <td className="border p-2 text-right">{item.width}</td>
              <td className="border p-2 text-right">{item.height}</td>
              <td className="border p-2 text-center">{item.quantity}</td>
              <td className="border p-2">{item.thickness}</td>
              <td className="border p-2">{item.additional}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}