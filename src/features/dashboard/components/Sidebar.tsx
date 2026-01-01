'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MenuItem } from '../types';

interface SidebarProps {
  menuItems: MenuItem[];
  activeItem?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ menuItems, activeItem }) => {
  const [expandedMenus, setExpandedMenus] = useState<string[]>(['2']); // Expand "Sản phẩm" by default

  const toggleMenu = (id: string) => {
    setExpandedMenus((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getSubmenuItems = (id: string) => {
    if (id === '2') { // Sản phẩm
      return [
        { label: 'Sản phẩm', path: '/products' },
        { label: 'Danh mục', path: '/categories' },
      ];
    }
    return [];
  };

  return (
    <aside className="w-64 bg-white h-screen fixed left-0 top-0 border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-600 rounded flex items-center justify-center text-white font-bold">
            W
          </div>
          <h1 className="text-xl font-bold text-gray-800">WMS</h1>
        </div>
      </div>

      {/* Menu Items */}
      <nav className="flex-1 overflow-y-auto py-4">
        {menuItems.map((item) => (
          <div key={item.id}>
            {item.hasSubmenu ? (
              <>
                <button
                  onClick={() => toggleMenu(item.id)}
                  className={`w-full px-6 py-3 flex items-center gap-3 transition-colors ${
                    activeItem === item.id
                      ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="flex-1 text-left text-sm font-medium">{item.label}</span>
                  <svg
                    className={`w-4 h-4 transition-transform ${
                      expandedMenus.includes(item.id) ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                
                {/* Submenu */}
                {expandedMenus.includes(item.id) && (
                  <div className="bg-gray-50">
                    {getSubmenuItems(item.id).map((subitem, idx) => (
                      <Link
                        key={idx}
                        href={subitem.path}
                        className="block px-12 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50"
                      >
                        {subitem.label}
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <Link href={item.path}>
                <div
                  className={`w-full px-6 py-3 flex items-center gap-3 transition-colors cursor-pointer ${
                    activeItem === item.id
                      ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="flex-1 text-left text-sm font-medium">{item.label}</span>
                </div>
              </Link>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
};
