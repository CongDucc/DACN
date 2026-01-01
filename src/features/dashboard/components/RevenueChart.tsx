'use client';

import React from 'react';
import { RevenueData } from '../types';

interface RevenueChartProps {
  data: RevenueData[];
}

export const RevenueChart: React.FC<RevenueChartProps> = ({ data }) => {
  // Calculate max value for scaling
  const maxRevenue = Math.max(...data.map(item => item.revenue));
  
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Doanh thu</h3>
        <select className="text-sm border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option>Tháng</option>
          <option>Tuần</option>
          <option>Năm</option>
        </select>
      </div>
      
      <div className="flex items-end justify-between h-64 gap-2">
        {data.map((item, index) => {
          const height = (item.revenue / maxRevenue) * 100;
          const isHighest = item.revenue === maxRevenue;
          
          return (
            <div key={index} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full flex items-end justify-center h-full">
                <div className="relative w-full max-w-[40px] group">
                  <div
                    className={`w-full transition-all duration-300 rounded-t-md ${
                      isHighest ? 'bg-gray-800' : 'bg-green-500'
                    } hover:opacity-80 cursor-pointer`}
                    style={{ height: `${height}%` }}
                  >
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {item.revenue.toLocaleString('vi-VN')}đ
                    </div>
                  </div>
                </div>
              </div>
              <span className="text-xs text-gray-600">{item.month}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
