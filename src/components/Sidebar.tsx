import type { Component } from 'solid-js';
import { A, useLocation } from '@solidjs/router';
import { LogOut, HeartPulse } from 'lucide-solid';
import './Sidebar.css';

interface NavItem {
  href: string;
  icon: any; // Lucide component
  label: string;
}

interface SidebarProps {
  role: 'patient' | 'doctor' | 'admin';
  navItems: NavItem[];
}

const Sidebar: Component<SidebarProps> = (props) => {
  const location = useLocation();

  return (
    <aside class="sidebar glass-panel">
      <div class="sidebar-header">
        <HeartPulse size={32} class="logo-icon text-gradient" />
        <h2>Aegis<span class="text-gradient">Health</span></h2>
      </div>

      <div class="role-badge">
        {props.role.toUpperCase()} PORTAL
      </div>

      <nav class="sidebar-nav">
        {props.navItems.map((item) => {
          const isActive = () => location.pathname === item.href;
          return (
            <A href={item.href} class={`nav-item ${isActive() ? 'active' : ''}`}>
              <item.icon size={20} />
              <span>{item.label}</span>
            </A>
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
