'use client';

import React from 'react';
import { TodayStats } from '../types';

interface TodayChartProps {
  data: TodayStats[];
}

export const TodayChart: React.FC<TodayChartProps> = ({ data }) => {
  // Calculate total for center display
  const total = data.reduce((sum, item) => sum + item.value, 0);
  
  // Calculate cumulative percentages for donut segments
  let cumulativePercentage = 0;
  
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Hôm nay</h3>
      
      <div className="flex flex-col items-center">
        {/* Donut Chart using CSS */}
        <div className="relative w-48 h-48 mb-6">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            {data.map((item, index) => {
              const percentage = (item.value / total) * 100;
              const startPercentage = cumulativePercentage;
              cumulativePercentage += percentage;
              
              // Calculate SVG circle parameters
              const radius = 40;
              const circumference = 2 * Math.PI * radius;
              const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
              const strokeDashoffset = -((startPercentage / 100) * circumference);
              
              return (
                <circle
                  key={index}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="20"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300 hover:opacity-80"
                />
              );
            })}
          </svg>
          
          {/* Center Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-xs text-gray-600">Tổng doanh thu</p>
            <p className="text-lg font-bold text-gray-900">{total.toLocaleString('vi-VN')}đ</p>
          </div>
        </div>
        
        {/* Legend */}
        <div className="w-full space-y-3">
          {data.map((item, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                ></div>
                <span className="text-sm text-gray-700">{item.name}</span>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {item.value.toLocaleString('vi-VN')}đ
                </p>
                <p className="text-xs text-gray-500">{item.percentage}%</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
