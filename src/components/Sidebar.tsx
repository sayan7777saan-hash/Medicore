import type { Component } from 'solid-js';
import { A, useLocation } from '@solidjs/router';
import { LogOut, HeartPulse } from 'lucide-solid';
import './Sidebar.css';

interface NavItem {
  href: string;
  icon: any; // Lucide component
  label: string;
  id?: string;
}

interface SidebarProps {
  role: 'patient' | 'doctor' | 'admin';
  navItems: NavItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
}

const Sidebar: Component<SidebarProps> = (props) => {
  const location = useLocation();

  return (
    <aside class="sidebar glass-panel">
      <div class="sidebar-header">
        <HeartPulse size={32} class="logo-icon text-gradient" />
        <h2>Medi<span class="text-gradient">core</span></h2>
      </div>

      <div class="role-badge">
        {props.role.toUpperCase()} PORTAL
      </div>

      <nav class="sidebar-nav">
        {props.navItems.map((item) => {
          const isActive = () => props.activeId ? props.activeId === item.id : location.pathname === item.href;
          return (
            <a 
              href={item.href} 
              class={`nav-item ${isActive() ? 'active' : ''}`}
              onClick={(e) => {
                if (props.onSelect && item.id) {
                  e.preventDefault();
                  props.onSelect(item.id);
                }
              }}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>

      <div class="sidebar-footer">
        <A href="/" class="nav-item logout">
          <LogOut size={20} />
          <span>Exit Portal</span>
        </A>
      </div>
    </aside>
  );
};

export default Sidebar;
